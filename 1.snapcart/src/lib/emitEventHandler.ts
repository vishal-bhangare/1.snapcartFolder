import axios from 'axios'

async function emitEventHandler(event: string, data: any, socketId?: string) {
  try {
    const socketServer = process.env.NEXT_PUBLIC_SOCKET_SERVER || "http://localhost:4000"
    
    console.log(`📤 Emitting event: "${event}"`, {
      socketId: socketId || "ALL (BROADCAST)",
      dataKeys: typeof data === 'object' ? Object.keys(data) : 'N/A',
      socketServer
    })

    const response = await axios.post(`${socketServer}/notify`, { socketId, event, data })
    console.log(`✅ Event "${event}" sent successfully to socket server`)
    return response.data
  } catch (error) {
    console.error(`❌ Failed to emit event "${event}":`, error)
    console.error(`   Make sure socket server is running at: ${process.env.NEXT_PUBLIC_SOCKET_SERVER || 'http://localhost:4000'}`)
  }
}

export default emitEventHandler
