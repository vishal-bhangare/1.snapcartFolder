import connectDb from "@/lib/db";
import emitEventHandler from "@/lib/emitEventHandler";
import DeliveryAssignment from "@/models/deliveryAssignment.model";
import Order from "@/models/order.model";
import User from "@/models/user.model";
import { stat } from "fs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req:NextRequest, context: { params: Promise<{ orderId: string; }>; }) {
    try {
        await connectDb()
        const {orderId}=await context.params
        const {status}=await req.json()
        const order=await Order.findById(orderId).populate("user")
        if(!order){
            return NextResponse.json(
                {message:"order not found"},
                {status:400}
            )
        }
        order.status=status
        let deliveryBoysPayload:any=[]
        
        console.log(`\n🔄 STATUS UPDATE: Order ${orderId} → ${status}`)
        
        if(status==="out of delivery" && !order.assignment){
            const {latitude,longitude}=order.address
            console.log("🔍 Searching for delivery boys near:", {latitude, longitude})
            
            // First, fetch ALL delivery boys to check
            const allDeliveryBoys = await User.find({ role: "deliveryBoy" })
            console.log("📦 Total delivery boys:", allDeliveryBoys.length)
            console.log("📍 Delivery boys locations:", allDeliveryBoys.map(b => ({
                id: b._id,
                name: b.name,
                location: b.location?.coordinates
            })))
            
            const nearByDeliveryBoys=await User.find({
                role:"deliveryBoy",
                location:{
                    $near:{
                        $geometry:{type:"Point",coordinates:[Number(longitude),Number(latitude)]},
                        $maxDistance:10000
                    }
                }
            })
            console.log("✅ Nearby delivery boys found:", nearByDeliveryBoys.length)
            
            const nearByIds=nearByDeliveryBoys.map((b)=>b._id)
            const busyIds=await DeliveryAssignment.find({
                assignedTo:{$in:nearByIds},
                status:{$nin:["brodcasted", "completed"]}
            }).distinct("assignedTo")
            const busyIdSet=new Set(busyIds.map(b=>String(b)))
            const availableDeliveryBoys=nearByDeliveryBoys.filter(
                b=>!busyIdSet.has(String(b._id))
            )
            console.log("🟢 Available delivery boys:", availableDeliveryBoys.length)
            
             let candidates=availableDeliveryBoys.map(b=>b._id)

             if(candidates.length==0){
                console.log("❌ No available delivery boys found nearby, trying fallback...")
                
                // Fallback: Try to find ANY available delivery boy without location requirement
                const fallbackDeliveryBoys = await User.find({
                    role: "deliveryBoy"
                })
                const fallbackBusyIds = await DeliveryAssignment.find({
                    assignedTo: { $in: fallbackDeliveryBoys.map(b => b._id) },
                    status: { $nin: ["brodcasted", "completed"] }
                }).distinct("assignedTo")
                
                const fallbackBusyIdSet = new Set(fallbackBusyIds.map(b => String(b)))
                const fallbackAvailable = fallbackDeliveryBoys.filter(
                    b => !fallbackBusyIdSet.has(String(b._id))
                )
                
                console.log("🔄 Fallback available delivery boys:", fallbackAvailable.length)
                
                if(fallbackAvailable.length === 0){
                    console.log("❌ No delivery boys available at all")
                    await order.save()
                    await emitEventHandler("order-status-update",{orderId:order._id,status:order.status})
                    return NextResponse.json(
                        {
                            message:"there is no available Delivery boys",
                            debug: {
                                totalDeliveryBoys: allDeliveryBoys.length,
                                nearbyDeliveryBoys: nearByDeliveryBoys.length,
                                availableDeliveryBoys: availableDeliveryBoys.length,
                                fallbackAvailable: fallbackAvailable.length
                            }
                        },
                        {status:200}
                    )
                }
                
                // Use fallback boys
                availableDeliveryBoys.push(...fallbackAvailable)
             }
   
             const deliveryAssignment=await DeliveryAssignment.create({
                order:order._id,
                brodcastedTo:candidates,
                status:"brodcasted"
             })

             await deliveryAssignment.populate("order");
             console.log("📤 Sending notifications to", candidates.length, "delivery boys")
             for(const boyId of candidates){
                const boy=await User.findById(boyId)
                console.log("📬 Notifying:", boy.name, "socketId:", boy.socketId)
                if(boy.socketId){
                    await emitEventHandler("new-assignment",deliveryAssignment,boy.socketId)
                    console.log("✉️ Notification sent to", boy.name)
                }else{
                    console.log("⚠️ No socket ID for", boy.name)
                }
             }

            
             order.assignment=deliveryAssignment._id
            deliveryBoysPayload=availableDeliveryBoys.map(b=>({
                id:b._id,
                name:b.name,
                mobile:b.mobile,
                latitude:b.location.coordinates[1],
                longitude:b.location.coordinates[0]
            }))
            await deliveryAssignment.populate("order")
            
        } else if(status === "out of delivery" && (order.assignment || order.assignedDeliveryBoy)) {
            // Notify already-assigned delivery boy when status changes to "out of delivery"
            console.log("🔔 Checking for assigned delivery boy - assignment:", order.assignment, "assignedDeliveryBoy:", order.assignedDeliveryBoy)
            
            let assignedBoy = null
            
            // Try to get from assignedDeliveryBoy field first
            if(order.assignedDeliveryBoy) {
                assignedBoy = await User.findById(order.assignedDeliveryBoy)
            }
            // Fallback to getting from assignment
            else if(order.assignment) {
                const assignment = await DeliveryAssignment.findById(order.assignment)
                if(assignment?.assignedTo) {
                    assignedBoy = await User.findById(assignment.assignedTo)
                }
            }
            
            if(assignedBoy) {
                console.log("📬 Notifying assigned delivery boy:", assignedBoy.name, "socketId:", assignedBoy.socketId)
                if(assignedBoy.socketId) {
                    await emitEventHandler("status-out-of-delivery", {
                        orderId: order._id,
                        assignmentId: order.assignment,
                        order: order,
                        status: "out of delivery"
                    }, assignedBoy.socketId)
                    console.log("✉️ Status notification sent to", assignedBoy.name)
                } else {
                    console.log("⚠️ No socket ID for assigned delivery boy:", assignedBoy.name)
                }
            } else {
                console.log("⚠️ No assigned delivery boy found for this order")
            }
        }

        await order.save()
        await order.populate("user")
      await emitEventHandler("order-status-update",{orderId:order._id,status:order.status})
        return NextResponse.json({
            assignment:order.assignment?._id,
            availableBoys:deliveryBoysPayload
        },{status:200})

    } catch (error) {
         return NextResponse.json({
           message:`update status error ${error}`
        },{status:500})
    }
}