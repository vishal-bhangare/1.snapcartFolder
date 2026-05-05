import { auth } from "@/auth";
import connectDb from "@/lib/db";
import DeliveryAssignment from "@/models/deliveryAssignment.model";
import { NextResponse } from "next/server";

export async function GET() {
    try {
       await connectDb()
       const session=await auth()
       console.log(`📥 Fetching assignments for delivery boy: ${session?.user?.id}`)
       
        const assignments=await DeliveryAssignment.find({
          brodcastedTo:session?.user?.id,
          status:"brodcasted"
        }).populate("order")
        
        console.log(`✅ Found ${assignments.length} pending assignments`)
        
        return NextResponse.json(
            assignments,{status:200}
        )
    } catch (error) {
        console.error(`❌ Get assignments error:`, error)
        return NextResponse.json(
           {message:`get assignments error ${error}`},{status:200}
        )
    }
}