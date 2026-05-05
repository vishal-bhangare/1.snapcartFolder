import express from "express"
import http from "http"
import dotenv from "dotenv"
import { Server } from "socket.io"
import axios from "axios"

dotenv.config()
const app=express()
app.use(express.json())
const server=http.createServer(app)
const port=process.env.PORT || 4000

const io=new Server(server,{
    cors:{
        origin: ["http://localhost:3000", "http://192.168.56.1:3000", process.env.NEXT_BASE_URL],
        methods: ["GET", "POST"],
        credentials: true
    },
    pingInterval: 25000,
    pingTimeout: 20000
})

io.on("connection",(socket)=>{

   socket.on("identity",async (userId)=>{
    
    await axios.post(`${process.env.NEXT_BASE_URL}/api/socket/connect`,{userId,socketId:socket.id})
   }) 

   socket.on("update-location",async ({userId,latitude,longitude})=>{
    const location={
        type:"Point",
        coordinates:[longitude,latitude]
    }
    await axios.post(`${process.env.NEXT_BASE_URL}/api/socket/update-location`,{userId,location})
     io.emit("update-deliveryBoy-location",{userId,location})
   })

   socket.on("join-room",(roomId)=>{
    console.log("join room with",roomId)
    socket.join(roomId)
   })

  socket.on("send-message",async (message)=>{
    console.log(message)
    await axios.post(`${process.env.NEXT_BASE_URL}/api/chat/save`,message)
    io.to(message.roomId).emit("send-message",message)
  })
  
    socket.on("disconnect",()=>{
console.log("user disconnected",socket.id)
    })

})


app.post("/notify",(req,res)=>{
    const {event,data,socketId}=req.body
    console.log(`\n📬 /notify endpoint called`)
    console.log(`  Event: "${event}"`)
    console.log(`  SocketId: ${socketId || "BROADCAST"}`)
    console.log(`  Data keys: ${typeof data === 'object' ? Object.keys(data).join(', ') : 'N/A'}`)
    
    if(socketId){
        console.log(`  ➡️ Emitting to specific socket: ${socketId}`)
        io.to(socketId).emit(event,data)
    }else{
        console.log(`  ➡️ Broadcasting to all sockets`)
        io.emit(event,data)
    }

    return res.status(200).json({"success":true})
})



server.listen(port,()=>{
    console.log("server started at",port)
})