import connectDb from "@/lib/db";
import DeliveryAssignment from "@/models/deliveryAssignment.model";
import Order from "@/models/order.model";
import User from "@/models/user.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, context: { params: Promise<{ orderId: string; }>; }) {
    try {
        await connectDb()
        const { orderId } = await context.params
        
        const order = await Order.findById(orderId).populate("user assignedDeliveryBoy")
        if (!order) {
            return NextResponse.json({ message: "Order not found" }, { status: 404 })
        }

        console.log("🔍 ==== ORDER DEBUG INFO ====")
        console.log("Order ID:", order._id)
        console.log("Order Status:", order.status)
        console.log("Order Address:", order.address)
        console.log("Assignment ID:", order.assignment)
        console.log("Assigned Delivery Boy:", order.assignedDeliveryBoy?._id)

        // Get assignment details
        let assignmentInfo: any = null
        if (order.assignment) {
            const assignment = await DeliveryAssignment.findById(order.assignment).populate("assignedTo")
            console.log("Assignment found:", assignment?.status)
            console.log("Assignment assignedTo:", assignment?.assignedTo?._id)
            assignmentInfo = {
                id: assignment?._id,
                status: assignment?.status,
                assignedTo: assignment?.assignedTo?._id,
                brodcastedTo: assignment?.brodcastedTo?.length || 0
            }
        }

        // Get delivery boy info if assigned
        let deliveryBoyInfo: any = null
        if (order.assignedDeliveryBoy) {
            const boy = await User.findById(order.assignedDeliveryBoy._id)
            console.log("Delivery Boy:", boy?.name)
            console.log("Delivery Boy Socket ID:", boy?.socketId)
            console.log("Delivery Boy Online:", boy?.isOnline)
            console.log("Delivery Boy Location:", boy?.location?.coordinates)
            deliveryBoyInfo = {
                id: boy?._id,
                name: boy?.name,
                socketId: boy?.socketId || "NOT SET",
                isOnline: boy?.isOnline,
                location: boy?.location?.coordinates || "NO LOCATION",
                hasValidLocation: !!(boy?.location?.coordinates && boy.location.coordinates[0] !== 0 && boy.location.coordinates[1] !== 0)
            }
        }

        // Check what would happen if we set to "out of delivery"
        let nearbyBoysInfo: any = null
        if (order.status !== "out of delivery" && !order.assignment) {
            const { latitude, longitude } = order.address
            console.log("🔍 Searching for delivery boys near:", { latitude, longitude })
            
            const nearByDeliveryBoys = await User.find({
                role: "deliveryBoy",
                location: {
                    $near: {
                        $geometry: { type: "Point", coordinates: [Number(longitude), Number(latitude)] },
                        $maxDistance: 10000
                    }
                }
            })
            console.log("✅ Nearby delivery boys found:", nearByDeliveryBoys.length)
            
            nearbyBoysInfo = nearByDeliveryBoys.map(b => ({
                id: b._id,
                name: b.name,
                socketId: b.socketId || "NOT SET",
                isOnline: b.isOnline,
                location: b.location?.coordinates,
                distance: "~calculated"
            }))
        }

        console.log("🔍 ==== END DEBUG ====")

        return NextResponse.json({
            order: {
                id: order._id,
                status: order.status,
                address: order.address,
                assignment: order.assignment,
                assignedDeliveryBoy: order.assignedDeliveryBoy?._id
            },
            assignment: assignmentInfo,
            deliveryBoy: deliveryBoyInfo,
            nearbyBoys: {
                count: nearbyBoysInfo?.length || 0,
                boys: nearbyBoysInfo
            },
            message: "Check server console for full debug logs"
        }, { status: 200 })
    } catch (error) {
        return NextResponse.json(
            { message: `Debug error: ${error}` },
            { status: 500 }
        )
    }
}
