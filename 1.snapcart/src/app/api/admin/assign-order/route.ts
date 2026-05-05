import connectDb from "@/lib/db";
import emitEventHandler from "@/lib/emitEventHandler";
import Order from "@/models/order.model";
import DeliveryAssignment from "@/models/deliveryAssignment.model";
import User from "@/models/user.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb()
        const { orderId, deliveryBoyId } = await req.json()
        
        if (!orderId || !deliveryBoyId) {
            return NextResponse.json(
                { message: "orderId and deliveryBoyId are required" },
                { status: 400 }
            )
        }

        // Check if order exists
        const order = await Order.findById(orderId)
        if (!order) {
            return NextResponse.json(
                { message: "Order not found" },
                { status: 404 }
            )
        }

        // Check if delivery boy exists
        const deliveryBoy = await User.findById(deliveryBoyId)
        if (!deliveryBoy || deliveryBoy.role !== "deliveryBoy") {
            return NextResponse.json(
                { message: "Delivery boy not found" },
                { status: 404 }
            )
        }

        // Check if assignment already exists for this order
        const existingAssignment = await DeliveryAssignment.findOne({ order: orderId })
        if (existingAssignment) {
            return NextResponse.json(
                { message: "Order is already assigned" },
                { status: 400 }
            )
        }

        // Create new assignment
        const newAssignment = await DeliveryAssignment.create({
            order: orderId,
            deliveryBoy: deliveryBoyId,
            status: "accepted"
        })

        // Update order with assignment reference
        order.assignment = newAssignment._id
        order.assignedDeliveryBoy = deliveryBoyId
        await order.save()

        // Emit event to notify delivery boy - send only to their socket
        await emitEventHandler("new-assignment", {
            _id: newAssignment._id,
            order: order,
            deliveryBoy: deliveryBoy,
            status: "accepted"
        }, deliveryBoy.socketId)

        // Emit event to update admin panel
        await emitEventHandler("order-assigned", {
            orderId: orderId,
            assignedDeliveryBoy: deliveryBoy
        })

        return NextResponse.json(
            { message: "Order assigned successfully", assignment: newAssignment },
            { status: 201 }
        )

    } catch (error) {
        return NextResponse.json(
            { message: `Assign order error ${error}` },
            { status: 500 }
        )
    }
}
