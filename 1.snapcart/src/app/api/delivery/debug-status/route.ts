import { auth } from "@/auth";
import connectDb from "@/lib/db";
import User from "@/models/user.model";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDb()
        const session = await auth()
        const userId = session?.user?.id
        
        if (!userId) {
            return NextResponse.json({ message: "Not authenticated" }, { status: 401 })
        }

        const user = await User.findById(userId)
        
        return NextResponse.json({
            userId,
            role: user?.role,
            location: user?.location,
            socketId: user?.socketId,
            isOnline: user?.isOnline,
            hasLocation: !!(user?.location?.coordinates && user.location.coordinates[0] !== 0 && user.location.coordinates[1] !== 0),
            message: "Debug info for delivery boy"
        }, { status: 200 })
    } catch (error) {
        return NextResponse.json(
            { message: `Debug error: ${error}` },
            { status: 500 }
        )
    }
}
