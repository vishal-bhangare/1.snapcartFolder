import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface IGrocery {
    _id: string,
    name: string,
    category: string,
    price: string,
    unit: string,
    quantity:number,
    image: string,
    createdAt?: Date,
    updatedAt?: Date
}
interface ICartSlice{
   cartData:IGrocery[],
   subTotal:number,
   deliveryFee:number,
   finalTotal:number
}

const initialState: ICartSlice = {
  cartData: [],
  subTotal: 0,
  deliveryFee: 40,
  finalTotal: 40
}

// Try to load from localStorage only on client-side
if (typeof window !== 'undefined') {
  try {
    const savedCart = localStorage.getItem('snapcart-cart')
    if (savedCart) {
      const parsed = JSON.parse(savedCart)
      if (parsed && typeof parsed === 'object') {
        initialState.cartData = Array.isArray(parsed.cartData) ? parsed.cartData : []
        initialState.subTotal = typeof parsed.subTotal === 'number' ? parsed.subTotal : 0
        initialState.deliveryFee = typeof parsed.deliveryFee === 'number' ? parsed.deliveryFee : 40
        initialState.finalTotal = typeof parsed.finalTotal === 'number' ? parsed.finalTotal : 40
      }
    }
  } catch (error) {
    console.error('Error loading cart from localStorage:', error)
  }
}

const cartSlice=createSlice({
   name:"cart",
   initialState ,
   reducers:{
    addToCart:(state,action:PayloadAction<IGrocery>)=>{
       state.cartData.push(action.payload) 
       cartSlice.caseReducers.calculateTotals(state)
       saveCartToLocalStorage(state)
    },
    increaseQuantity:(state,action:PayloadAction<string>)=>{
        const item=state.cartData.find(i=>i._id==action.payload)
        if(item){
         item.quantity=item.quantity + 1
        }
         cartSlice.caseReducers.calculateTotals(state)
         saveCartToLocalStorage(state)
    }
    ,
    decreaseQuantity:(state,action:PayloadAction<string>)=>{
      const item=state.cartData.find(i=>i._id==action.payload)
  if(item?.quantity && item.quantity>1){
   item.quantity=item.quantity-1
  }else{
   state.cartData=state.cartData.filter(i=>i._id!==action.payload)
  }
 cartSlice.caseReducers.calculateTotals(state)
 saveCartToLocalStorage(state)
    },
    removeFromCart:(state,action:PayloadAction<string>)=>{
       state.cartData=state.cartData.filter(i=>i._id!==action.payload)
        cartSlice.caseReducers.calculateTotals(state)
        saveCartToLocalStorage(state)
    },
    clearCart:(state)=>{
       state.cartData=[]
       state.subTotal=0
       state.deliveryFee=40
       state.finalTotal=40
       saveCartToLocalStorage(state)
    },
    calculateTotals:(state)=>{
      state.subTotal=state.cartData.reduce((sum,item)=>{
        const price=parseFloat(String(item.price))
        const numPrice=isNaN(price) || price < 0 ? 0 : price
        const qty=Number(item.quantity) || 0
        return sum + (numPrice * qty)
      },0)
      state.subTotal = Math.max(0, state.subTotal)
      state.deliveryFee=state.subTotal > 100 ? 0 : 40
      state.finalTotal = state.subTotal + state.deliveryFee
    }
   }
})

const saveCartToLocalStorage = (state: ICartSlice) => {
  if (typeof window !== 'undefined') {
    try {
      const dataToSave = {
        cartData: state.cartData || [],
        subTotal: typeof state.subTotal === 'number' ? state.subTotal : 0,
        deliveryFee: typeof state.deliveryFee === 'number' ? state.deliveryFee : 40,
        finalTotal: typeof state.finalTotal === 'number' ? state.finalTotal : 40
      }
      localStorage.setItem('snapcart-cart', JSON.stringify(dataToSave))
    } catch (error) {
      console.error('Error saving cart to localStorage:', error)
    }
  }
}

export const {addToCart,increaseQuantity,decreaseQuantity,removeFromCart,clearCart}=cartSlice.actions
export default cartSlice.reducer
