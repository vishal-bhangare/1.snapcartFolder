'use client'
import { getSocket, waitForSocketConnection } from '@/lib/socket'
import { IDeliveryAssigment } from '@/models/deliveryAssignment.model'
import { RootState } from '@/redux/store'
import axios from 'axios'
import { resolveSoa } from 'dns'
import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import dynamic from 'next/dynamic'
import DeliveryChat from './DeliveryChat'
import { div } from 'motion/react-client'
import { Loader } from 'lucide-react'
import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const LiveMap = dynamic(() => import('./LiveMap'), { ssr: false })

interface ILocation {
  latitude: number,
  longitude: number
}
function DeliveryBoyDashboard({earning}:{earning:number}) {
  const [assignments, setAssignments] = useState<any[]>([])
  const { userData } = useSelector((state: RootState) => state.user)
  const [activeOrder, setActiveOrder] = useState<any>(null)
  const [showOtpBox,setShowOtpBox]=useState(false)
  const [otpError,setOtpError]=useState("")
  const [sendOtpLoading,setSendOtpLoading]=useState(false)
  const [verifyOtpLoading,setVerifyOtpLoading]=useState(false)
  const [otp,setOtp]=useState("")
  const [userLocation, setUserLocation] = useState<ILocation>(
    {
      latitude: 0,
      longitude: 0
    }
  )
  const [deliveryBoyLocation, setDeliveryBoyLocation] = useState<ILocation>({
    latitude: 0,
    longitude: 0
  })
  const fetchAssignments = async () => {
    try {
      const result = await axios.get("/api/delivery/get-assignments")
      setAssignments(result.data)
    } catch (error) {
      console.log(error)
    }
  }

  // Fetch assignments on component mount
  useEffect(() => {
    if (!userData?._id) return
    fetchAssignments()
  }, [userData?._id])

  // Get initial location and emit it
  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lon = pos.coords.longitude
        setDeliveryBoyLocation({
          latitude: lat,
          longitude: lon
        })
        const socket = getSocket()
        socket.emit("update-location", {
          userId: userData?._id,
          latitude: lat,
          longitude: lon
        })
      },
      (err) => console.log("Initial location error:", err),
      { enableHighAccuracy: true, timeout: 5000 }
    )
  }, [userData?._id])

  useEffect(() => {
    const setupSocket = async () => {
      const socket = await waitForSocketConnection()
      if (!userData?._id) return
      // Emit identity to save socket ID
      console.log("📱 Connected to socket server, emitting identity for user:", userData._id, "socket id:", socket.id)
      socket.emit("identity", userData._id)
      console.log("✅ Identity sent to socket server")
    }
    
    if (userData?._id) {
      setupSocket()
    }
  }, [userData?._id])

  // Watch location and emit updates
  useEffect(() => {
    if (!navigator.geolocation || !userData?._id) return
    
    const setupLocationWatcher = async () => {
      const socket = await waitForSocketConnection()
      
      const watcher = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude
          const lon = pos.coords.longitude
          setDeliveryBoyLocation({
            latitude: lat,
            longitude: lon
          })
          socket.emit("update-location", {
            userId: userData._id,
            latitude: lat,
            longitude: lon
          })
        },
        (err) => console.log("Location watch error:", err),
        { enableHighAccuracy: true }
      )
      
      return watcher
    }
    
    let watcher: number
    setupLocationWatcher().then(w => watcher = w)
    
    return () => {
      if (watcher !== undefined) {
        navigator.geolocation.clearWatch(watcher)
      }
    }
  }, [userData?._id])

  useEffect((): any => {
    const socket = getSocket()
    console.log("⚙️ Setting up socket event listeners, socket connected:", socket?.connected)

    socket.on("new-assignment", (deliveryAssignment) => {
      console.log("✅ New assignment received:", deliveryAssignment)
      setAssignments((prev) => [...prev, deliveryAssignment])
      fetchAssignments() // Refresh to get latest data
    })

    socket.on("status-out-of-delivery", (data) => {
      console.log("📍 Status changed to out-of-delivery:", data)
      alert("🚗 Order status changed to Out of Delivery! Start heading to customer location.")
      fetchCurrentOrder()
      fetchAssignments()
    })

    socket.on("test-notification", (data) => {
      console.log("🧪 TEST NOTIFICATION RECEIVED:", data)
      alert("🧪 Socket Test Successful! Check console for details.")
    })

    // Debug: Log all events for troubleshooting
    socket.onAny((event, ...args) => {
      if (!["status-out-of-delivery", "new-assignment", "test-notification"].includes(event)) {
        console.log(`📨 Other socket event received: "${event}"`, args)
      }
    })

    return () => {
      socket.off("new-assignment")
      socket.off("status-out-of-delivery")
      socket.off("test-notification")
    }
  }, [])

  // Polling fallback: refresh assignments every 5 seconds
  useEffect(() => {
    if (!userData?._id) return
    const interval = setInterval(() => {
      fetchAssignments()
    }, 5000)
    return () => clearInterval(interval)
  }, [userData?._id])

  const handleAccept = async (id: string) => {
    try {
      const result = await axios.get(`/api/delivery/assignment/${id}/accept-assignment`)
      fetchCurrentOrder()
    } catch (error) {
    console.log(error)
    }
  }


  const fetchCurrentOrder = async () => {
    try {
      const result = await axios.get("/api/delivery/current-order")
      if (result.data.active) {
        setActiveOrder(result.data.assignment)
        setUserLocation({
          latitude: result.data.assignment.order.address.latitude,
          longitude: result.data.assignment.order.address.longitude
        })
      }

    } catch (error) {
      console.log(error)
    }
  }


  useEffect(():any=>{
const socket=getSocket()
socket.on("update-deliveryBoy-location",({userId,location})=>{
  setDeliveryBoyLocation({
    latitude:location.coordinates[1],
    longitude:location.coordinates[0]
  })
})
return ()=>socket.off("update-deliveryBoy-location")
  },[])




  useEffect(() => {
    fetchCurrentOrder()
    fetchAssignments()
  }, [userData])


const sendOtp=async ()=>{
  setSendOtpLoading(true)
  try {
    const result=await axios.post("/api/delivery/otp/send",{orderId:activeOrder.order._id})
    console.log(result.data)
    setShowOtpBox(true)
    setSendOtpLoading(false)
  } catch (error) {
    console.log(error)
    setSendOtpLoading(false)
  }
}

const verifyOtp=async ()=>{
  setVerifyOtpLoading(true)
  try {
    const result=await axios.post("/api/delivery/otp/verify",{orderId:activeOrder.order._id,otp})
    console.log(result.data)
    setActiveOrder(null)
    setOtp("")
    setShowOtpBox(false)
    setVerifyOtpLoading(false)
    await fetchCurrentOrder()
    await fetchAssignments()
  } catch (error) {
   setOtpError("Otp Verification Error")
   setVerifyOtpLoading(false)
  }
}

if(!activeOrder && assignments.length===0){
 
  const todayEarning=[
    {name:"Today",
     earning,
     deliveries:earning/40
    }
  ]
  return (
    <div className='flex items-center justify-center min-h-screen bg-linear-to-br from-white to-green-50 p-6'>
      <div className='max-w-md w-full text-center'>
      <h2 className='text-2xl font-bold text-gray-800'>No Active Deliveries 🚛</h2>
      <p className='text-gray-500 mb-5'>Stay online to receive new orders</p>

      <div className='bg-white border rounded-xl shadow-xl p-6'>
        <h2 className='font-medium text-green-700 mb-2'>Today's Performance</h2>
         <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={todayEarning}>
         <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="earning" name="Earnings (₹)" />
                <Bar dataKey="deliveries" name="Deliveries" />

                    </BarChart>
                </ResponsiveContainer>

         <p className='mt-4 text-lg font-bold text-green-700'>{earning || 0} Earned today</p>
         <button className='mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg' onClick={() => fetchAssignments()}>Refresh Assignments</button>

      </div>
      </div>
     
    </div>
  )
}

  if (activeOrder && userLocation) {
    return (
      <div className='p-4 pt-[120px] min-h-screen bg-gray-50'>
        <div className='max-w-3xl mx-auto'>
          <h1 className='text-2xl font-bold text-green-700 mb-2'>Active Delivery</h1>
          <p className='text-gray-600 text-sm mb-4'>order#{activeOrder.order._id.slice(-6)}</p>

          <div className='rounded-xl border shadow-lg overflow-hidden mb-6'>
            <LiveMap userLocation={userLocation} deliveryBoyLocation={deliveryBoyLocation} />
          </div>
          <DeliveryChat orderId={activeOrder.order._id} deliveryBoyId={userData?._id?.toString()!}/>
          <div className='mt-6 bg-white rounded-xl border shadow p-6'>
            {!activeOrder.order.deliveryOtpVerification && !showOtpBox && (
             <button
             onClick={sendOtp}
             className='w-full py-4 bg-green-600 text-center text-white rounded-lg'
             >{sendOtpLoading?<Loader size={16} className='animate-spin text-white text-center'/>:"Mark as Delivered"}</button>
            )}
            {
              showOtpBox &&
              <div className='mt-4'>
             <input type="text" className='w-full py-3 border rounded-lg text-center' placeholder='Enter Otp' maxLength={4} onChange={(e)=>setOtp(e.target.value)} value={otp}/>
             <button className='w-full mt-4 bg-blue-600 text-white py-3 text-center rounded-lg' onClick={verifyOtp}>{verifyOtpLoading?<Loader size={16} className='animate-spin text-white text-center'/>:"Verify OTP"}</button>
             {otpError && <div className='text-red-600 mt-2'>{otpError}</div>}

              </div>
            }
           {activeOrder.order.deliveryOtpVerification && <div className='text-green-700 text-center font-bold'>Delivery completed!</div>}

             
          </div>


        </div>


      </div>
    )
  }


  return (
    <div className='w-full min-h-screen bg-gray-50 p-4'>
      <div className="max-w-3xl mx-auto">
        <h2 className='text-2xl font-bold mt-[120px] mb-[30px]'>Delivery Assigments</h2>

        {assignments.map((a,index) => (
          <div key={index} className='p-5 bg-white rounded-xl shadow mb-4  border'>
            <p ><b>Order Id </b> #{a?.order._id.slice(-6)}</p>
            <p className='text-gray-600'>{a.order.address.fullAddress}</p>

            <div className='flex gap-3 mt-4'>
              <button className='flex-1 bg-green-600 text-white py-2 rounded-lg'
                onClick={() => handleAccept(a._id)}
              >Accept</button>
              <button className='flex-1 bg-red-600 text-white py-2 rounded-lg'>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DeliveryBoyDashboard
