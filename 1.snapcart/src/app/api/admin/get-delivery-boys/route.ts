import connectDb from "@/lib/db";
import User from "@/models/user.model";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDb()
        
        // Get all delivery boys
        const deliveryBoys = await User.find({ role: "deliveryBoy" }).select("_id name mobile email image")
        
        return NextResponse.json(
            deliveryBoys,
            { status: 200 }
        )

    } catch (error) {
        return NextResponse.json(
            { message: `Error fetching delivery boys ${error}` },
            { status: 500 }
        )
    }
}
