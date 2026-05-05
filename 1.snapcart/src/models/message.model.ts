import mongoose from "mongoose";

export interface IMessage{
    _id?:mongoose.Types.ObjectId,
    roomId:mongoose.Types.ObjectId,
    text:string,
    senderId:mongoose.Types.ObjectId,
    time:string,
     createdAt?:Date,
    updatedAt?:Date
}

const messageSchema=new mongoose.Schema<IMessage>({
roomId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Order"
},
text:{
    type:String
},
senderId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User"
},
time:String
},{timestamps:true})

let Message: any;

try {
  Message = mongoose.model("Message", messageSchema)
} catch (error: any) {
  if (error.name === "OverwriteModelError") {
    Message = mongoose.models.Message
  } else {
    throw error
  }
}

export default Message