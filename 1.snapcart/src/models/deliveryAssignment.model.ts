import mongoose from "mongoose";

export interface IDeliveryAssigment{
    _id?:mongoose.Types.ObjectId
    order:mongoose.Types.ObjectId
    brodcastedTo:mongoose.Types.ObjectId[]
    assignedTo:mongoose.Types.ObjectId | null
    status:"brodcasted" | "assigned" | "completed"
    acceptedAt:Date
    createdAt?:Date
    updatedAt?:Date
}

const deliveryAssignmentSchema=new mongoose.Schema<IDeliveryAssigment>({
    order:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Order"
    },
    brodcastedTo:[
        {
           type:mongoose.Schema.Types.ObjectId,
           ref:"User"  
        }
    ],
    assignedTo:{
           type:mongoose.Schema.Types.ObjectId,
           ref:"User"
    },
    status:{
        type:String,
        enum:["brodcasted","assigned" , "completed"],
        default:"brodcasted"
    },
    acceptedAt:{
        type:Date
    }
},{timestamps:true})


let DeliveryAssignment: any;

try {
  DeliveryAssignment = mongoose.model("DeliveryAssignment", deliveryAssignmentSchema)
} catch (error: any) {
  if (error.name === "OverwriteModelError") {
    DeliveryAssignment = mongoose.models.DeliveryAssignment
  } else {
    throw error
  }
}

export default DeliveryAssignment