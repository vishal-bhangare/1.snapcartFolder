import { auth } from '@/auth'
import AdminDashboard from '@/components/AdminDashboard'
import DeliveryBoy from '@/components/DeliveryBoy'
import EditRoleMobile from '@/components/EditRoleMobile'
import Footer from '@/components/Footer'
import GeoUpdater from '@/components/GeoUpdater'

import Nav from '@/components/Nav'
import UserDashboard from '@/components/UserDashboard'
import connectDb from '@/lib/db'
import Grocery, { IGrocery } from '@/models/grocery.model'

import User from '@/models/user.model'
import Link from 'next/link'

import { redirect } from 'next/navigation'



async function Home(props:{
  searchParams:Promise<{
    q:string
  }>
}) {

const searchParams=await props.searchParams

  await connectDb()
  const session = await auth()
  
  // If no session, show welcome page
  if (!session) {
    return (
      <div className='min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex flex-col items-center justify-center px-4'>
        <div className='text-center max-w-md'>
          <h1 className='text-5xl font-bold text-green-700 mb-4'>Apna Bazzar 🛒</h1>
          <p className='text-gray-600 text-lg mb-8'>Fast & Easy Grocery Delivery</p>
          <div className='space-y-4'>
            <Link href='/login' className='block w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition'>
              Login
            </Link>
            <Link href='/register' className='block w-full bg-white hover:bg-gray-50 text-green-600 font-bold py-3 rounded-lg border-2 border-green-600 transition'>
              Register
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const user = await User.findById(session?.user?.id)
 if (!user) redirect("/login")

  const inComplete = !user.mobile || !user.role || (!user.mobile && user.role == "user")
  if (inComplete) {
    return <EditRoleMobile />
  }

  const plainUser = JSON.parse(JSON.stringify(user))

let groceryList:IGrocery[]=[]

if(user.role==="user"){
  if(searchParams.q){
    groceryList=await Grocery.find({
     $or:[
      { name: { $regex: searchParams?.q || "", $options: "i" } },
    { category: { $regex: searchParams?.q || "", $options: "i" } },
     ]
    })
  }else{
    groceryList=await Grocery.find({})
     

  }
}



  return (
    <>
      <Nav user={plainUser} />
      <GeoUpdater userId={plainUser._id}/>
      {user.role == "user" ? (
        <UserDashboard groceryList={groceryList}/>
      ) : user.role == "admin" ? (
        <AdminDashboard />
      ) : <DeliveryBoy />}
      <Footer/>
    </>
  )
}

export default Home
