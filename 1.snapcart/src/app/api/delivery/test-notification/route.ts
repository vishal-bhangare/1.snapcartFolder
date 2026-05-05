import { auth } from "@/auth";
import connectDb from "@/lib/db";
import emitEventHandler from "@/lib/emitEventHandler";
import DeliveryAssignment from "@/models/deliveryAssignment.model";
import Order from "@/models/order.model";
import User from "@/models/user.model";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDb()
        const session = await auth()
        const deliveryBoyId = session?.user?.id
        
        if (!session?.user?.id) {
            return NextResponse.json({ message: "Not authenticated" }, { status: 401 })
        }

        // Get current user (delivery boy)
        const deliveryBoy = await User.findById(deliveryBoyId)
        console.log("📋 Delivery Boy Debug Info:")
        console.log("  Name:", deliveryBoy?.name)
        console.log("  Role:", deliveryBoy?.role)
        console.log("  Socket ID:", deliveryBoy?.socketId)
        console.log("  Is Online:", deliveryBoy?.isOnline)
        console.log("  Location:", deliveryBoy?.location?.coordinates)

        // Get all orders with "out of delivery" status
        const pendingOrders = await Order.find({ status: "out of delivery" })
        console.log("📦 Pending Orders:", pendingOrders.length)

        // Get all assignments for this delivery boy
        const myAssignments = await DeliveryAssignment.find({
            brodcastedTo: deliveryBoyId
        })
        console.log("📥 Assignments sent to me:", myAssignments.length)

        // Send test notification
        if (deliveryBoy?.socketId) {
            console.log("🧪 Sending TEST notification to socket:", deliveryBoy.socketId)
            await emitEventHandler("test-notification", {
                message: "Test notification received!",
                timestamp: new Date().toISOString()
            }, deliveryBoy.socketId)
            
            // Also send status-out-of-delivery test
            console.log("🧪 Sending STATUS-OUT-OF-DELIVERY test to socket:", deliveryBoy.socketId)
            await emitEventHandler("status-out-of-delivery", {
                orderId: "TEST_ORDER_ID",
                message: "This is a test status update notification!",
                timestamp: new Date().toISOString()
            }, deliveryBoy.socketId)
        }

        return NextResponse.json({
            deliveryBoy: {
                name: deliveryBoy?.name,
                role: deliveryBoy?.role,
                socketId: deliveryBoy?.socketId || "NO SOCKET ID",
                isOnline: deliveryBoy?.isOnline,
                location: deliveryBoy?.location?.coordinates || "NO LOCATION"
            },
            stats: {
                pendingOrders: pendingOrders.length,
                assignmentsForMe: myAssignments.length,
                testNotificationSent: !!deliveryBoy?.socketId
            },
            message: "Debug info generated. Check browser console for test notification."
        }, { status: 200 })
    } catch (error) {
        return NextResponse.json(
            { message: `Test error: ${error}` },
            { status: 500 }
        )
    }
}
