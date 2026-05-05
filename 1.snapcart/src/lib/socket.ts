import { io, Socket } from "socket.io-client"

let socket: Socket | null = null
let connectionPromise: Promise<Socket> | null = null

export const getSocket = () => {
  if (!socket) {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_SERVER || "http://localhost:4000"
    console.log("🔌 Connecting to socket server:", socketUrl)
    
    socket = io(socketUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 10,
      transports: ['websocket', 'polling'],
      autoConnect: true
    })

    socket.on("connect", () => {
      console.log("✅ Socket connected successfully")
    })

    socket.on("disconnect", () => {
      console.log("❌ Socket disconnected")
      socket = null
      connectionPromise = null
    })

    socket.on("connect_error", (error) => {
      console.log("⚠️ Socket connection error (this is normal if server isn't ready):", error.message)
    })

    socket.on("error", (error) => {
      console.log("⚠️ Socket error:", error)
    })
  }
  
  return socket
}

export const waitForSocketConnection = (): Promise<Socket> => {
  return new Promise((resolve) => {
    const socket = getSocket()
    if (socket && socket.connected) {
      resolve(socket)
    } else {
      socket?.on("connect", () => {
        resolve(socket)
      })
    }
  })
}