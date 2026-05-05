'use client'

import React, { useEffect, useState } from 'react'
import { motion } from "motion/react"
import { ChevronDown, ChevronUp, CreditCard, MapPin, Package, Phone, Truck, User, UserCheck, Loader } from 'lucide-react'
import Image from 'next/image'
import axios from 'axios'

import { IUser } from '@/models/user.model'
import { getSocket } from '@/lib/socket'
interface IOrder {
    _id?: string
    user: string
    items: [
        {
            grocery: string,
            name: string,
            price: string,
            unit: string,
            image: string
            quantity: number
        }
    ]
    ,
    isPaid: boolean
    totalAmount: number,
    paymentMethod: "cod" | "online"
    address: {
        fullName: string,
        mobile: string,
        city: string,
        state: string,
        pincode: string,
        fullAddress: string,
        latitude: number,
        longitude: number
    }
    assignment?: string
    assignedDeliveryBoy?: IUser
    status: "pending" | "out of delivery" | "delivered",
    createdAt?: Date
    updatedAt?: Date
}
function AdminOrderCard({ order }: { order: IOrder }) {
    const [expanded, setExpanded] = useState(false)
    const [status, setStatus] = useState<string>("pending")
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [deliveryBoys, setDeliveryBoys] = useState<IUser[]>([])
    const [assignLoading, setAssignLoading] = useState(false)
    const statusOptions = ["pending", "out of delivery"]
    
    // Fetch available delivery boys
    useEffect(() => {
        const fetchDeliveryBoys = async () => {
            try {
                const result = await axios.get("/api/admin/get-delivery-boys")
                setDeliveryBoys(result.data)
            } catch (error) {
                console.log("Error fetching delivery boys:", error)
            }
        }
        if (showAssignModal && !order.assignedDeliveryBoy && deliveryBoys.length === 0) {
            fetchDeliveryBoys()
        }
    }, [showAssignModal, order.assignedDeliveryBoy, deliveryBoys.length])
    
    const updateStatus = async (orderId: string, status: string) => {
        try {
            const result = await axios.post(`/api/admin/update-order-status/${orderId}`, { status })
            console.log(result.data)
            setStatus(status)
           
        } catch (error) {
            console.log(error)
        }
    }
    
    const assignOrder = async (deliveryBoyId: string) => {
        setAssignLoading(true)
        try {
            const result = await axios.post("/api/admin/assign-order", {
                orderId: order._id,
                deliveryBoyId
            })
            console.log("Order assigned:", result.data)
            setShowAssignModal(false)
            // Trigger a refresh - this will be picked up by the parent component's socket listener
            alert(`✅ Order assigned to ${deliveryBoys.find(b => b._id?.toString() === deliveryBoyId)?.name}!`)
        } catch (error: any) {
            console.log("Assignment error:", error)
            alert(`❌ Failed to assign order: ${error.response?.data?.message || 'Unknown error'}`)
        } finally {
            setAssignLoading(false)
        }
    }

    useEffect(()=>{
      setStatus(order.status)
    },[order])
    useEffect(():any=>{
    const socket=getSocket()
    socket.on("order-status-update",(data)=>{
        if(data.orderId.toString()==order?._id!.toString()){
            setStatus(data.status)
        }
    })
    return ()=>socket.off("order-status-update")
        },[])
    return (
        <motion.div
            key={order._id?.toString()}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white shadow-md hover:shadow-lg border border-gray-100 rounded-2xl p-6 transition-all "
        >
            <div className='flex flex-col md:flex-row md:items-start md:justify-between gap-4'>
                <div className='space-y-1'>
                    <p className='text-lg font-bold flex items-center gap-2 text-green-700'>
                        <Package size={20} />
                        Order #{order._id?.toString().slice(-6)}
                    </p>
                    {status!="delivered" &&  <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full border ${order.isPaid
                            ? "bg-green-100 text-green-700 border-green-300"
                            : "bg-red-100 text-red-700 border-red-300"
                        }`}>
                        {order.isPaid ? "Paid" : "Unpaid"}
                    </span>}
                   
                    <p className='text-gray-500 text-sm' suppressHydrationWarning>
                        {new Date(order.createdAt!).toLocaleString()}
                    </p>


                    <div className='mt-3 space-y-1 text-gray-700 text-sm'>
                        <p className='flex items-center gap-2 font-semibold'>
                            <User size={16} className='text-green-600' />
                            <span>{order?.address.fullName}</span>
                        </p>
                        <p className='flex items-center gap-2 font-semibold'>
                            <Phone size={16} className='text-green-600' />
                            <span>{order?.address.mobile}</span>
                        </p>
                        <p className='flex items-center gap-2 font-semibold'>
                            <MapPin size={16} className='text-green-600' />
                            <span>{order?.address.fullAddress}</span>
                        </p>

                    </div>

                    <p className='mt-3 flex items-center gap-2 text-sm text-gray-700'>
                        <CreditCard size={16} className='text-green-600' />
                        <span>{order.paymentMethod === "cod" ? "Cash On Delivery" : "Online Payment"}</span>
                    </p>
              
              {order.assignedDeliveryBoy && <div className='mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between'>
                <div className='flex items-center gap-3 text-sm text-gray-700'>
                  <UserCheck className="text-blue-600" size={18}/>
                  <div className='font-semibold text-gray-800'>
                    <p className=''>Assigned to : <span>{order.assignedDeliveryBoy.name}</span></p>
                    <p className='text-xs text-gray-600'>📞 +91 {order.assignedDeliveryBoy.mobile}</p>
                  </div>
                </div>

                <a href={`tel:${order.assignedDeliveryBoy.mobile}`} className='bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700 transition'>Call</a>
                </div>}



                </div>

                <div className='flex flex-col items-start md:items-end gap-2'>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${status === "delivered"
                            ? "bg-green-100 text-green-700"
                            : status === "pending"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-blue-100 text-blue-700"
                        }`}>
                        {status}
                    </span>
                   {status !="delivered" && <select className='border border-gray-300 rounded-lg px-3 py-1 text-sm shadow-sm hover:border-green-400 transition focus:ring-2 focus:ring-green-500 outline-none'
                        value={status}
                        onChange={(e) => updateStatus(order._id?.toString()!, e.target.value)}
                    >
                        {statusOptions.map(st => (
                            <option key={st} value={st}>{st.toUpperCase()}</option>
                        ))}
                    </select>}
                   {status !="delivered" && !order.assignedDeliveryBoy && <button 
                        onClick={() => setShowAssignModal(!showAssignModal)}
                        className='border border-green-400 bg-green-50 text-green-700 rounded-lg px-3 py-1 text-xs font-semibold hover:bg-green-100 transition'
                    >
                        <Truck size={14} className='inline mr-1'/>
                        Assign Delivery
                    </button>}
                    
                </div>
            </div>
            <div className='border-t border-gray-200 mt-3 pt-3'>
                <button
                    onClick={() => setExpanded(prev => !prev)}
                    className='w-full flex justify-between items-center text-sm font-medium text-gray-700 hover:text-green-700 transition'
                >

                    <span className='flex items-center gap-2'>
                        <Package size={16} className="text-green-600" />
                        {expanded ? "Hide Order Items" : `view ${order.items.length} Items`}
                    </span>

                    {expanded ? <ChevronUp size={16} className="text-green-600" /> : <ChevronDown size={16} className="text-green-600" />}

                </button>

                <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{
                        height: expanded ? "auto" : 0,
                        opacity: expanded ? 1 : 0,
                    }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                >
                    <div className='mt-3 space-y-3'>
                        {order.items.map((item, index) => (
                            <div
                                key={index}
                                className='flex justify-between items-center bg-gray-50 rounded-xl px-3 py-2 hover:bg-gray-100 transition'>
                                <div className='flex items-center gap-3'>
                                    <Image src={item.image} alt={item.name} width={48} height={48} className=" rounded-lg object-cover border border-gray-200" />
                                    <div>
                                        <p className='text-sm font-medium text-gray-800'>{item.name}</p>
                                        <p className='text-xs text-gray-500'>{item.quantity} x {item.unit}</p>
                                    </div>
                                </div>
                                <p className='text-sm font-semibold text-gray-800'>₹{Number(item.price) * item.quantity}</p>

                            </div>
                        ))}
                    </div>

                </motion.div>

            </div>
            <div className='border-t pt-3 mt-3 flex justify-between items-center text-sm font-semibold text-gray-800'>
                <div className='flex items-center gap-2 text-gray-700 text-sm'>
                    <Truck size={16} className="text-green-600" />
                    <span>Delivery: <span className='text-green-700 font-semibold'>{status}</span></span>
                </div>
                <div>
                    Total: <span className='text-green-700 font-bold'>₹{order.totalAmount}</span>
                </div>
            </div>
            
            {showAssignModal && !order.assignedDeliveryBoy && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className='mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200'
                >
                    <div className='flex justify-between items-center mb-3'>
                        <p className='text-sm font-semibold text-gray-800'>Select Delivery Boy:</p>
                        <button
                            onClick={() => setShowAssignModal(false)}
                            className='text-gray-400 hover:text-gray-600 text-lg'
                        >
                            ✕
                        </button>
                    </div>
                    <div className='space-y-2 max-h-60 overflow-y-auto'>
                        {deliveryBoys && deliveryBoys.length > 0 ? (
                            deliveryBoys.map((boy) => (
                                <button
                                    key={boy._id?.toString()}
                                    onClick={() => assignOrder(boy._id?.toString()!)}
                                    disabled={assignLoading}
                                    className='w-full text-left p-3 bg-white border border-blue-300 rounded-lg hover:bg-blue-100 transition text-sm text-gray-700 flex justify-between items-center disabled:opacity-50'
                                >
                                    <div>
                                        <p className='font-medium text-gray-800'>{boy.name}</p>
                                        <p className='text-xs text-gray-500'>📞 {boy.mobile}</p>
                                    </div>
                                    {assignLoading && <Loader size={16} className='animate-spin text-blue-600'/>}
                                </button>
                            ))
                        ) : (
                            <p className='text-center text-gray-600 py-4'>No delivery boys available</p>
                        )}
                    </div>
                </motion.div>
            )}
        </motion.div>
    )
}

export default AdminOrderCard
