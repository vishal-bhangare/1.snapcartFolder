import mongoose from "mongoose";

export interface IGrocery {
    _id?: mongoose.Types.ObjectId,
    name: string,
    category: string,
    price: string,
    unit: string,
    image: string,
    createdAt?: Date,
    updatedAt?: Date
}

const grocerySchema = new mongoose.Schema<IGrocery>({
    name: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: [
            "Fruits & Vegetables",
            "Dairy & Eggs",
            "Rice, Atta & Grains",
            "Snacks & Biscuits",
            "Spices & Masalas",
            "Beverages & Drinks",
            "Personal Care",
            "Household Essentials",
            "Instant & Packaged Food",
            "Baby & Pet Care"
        ],
        required: true
    },
    price: {
        type: String,
        required: true

    }
    ,
    unit: {
        type: String,
        required: true,
        enum:[
            "kg", "g", "liter", "ml", "piece", "pack"
        ]

    }
    ,
    image: {
        type: String,
        required: true

    }
}, {
    timestamps: true
})


let Grocery: any;

try {
  Grocery = mongoose.model("Grocery", grocerySchema)
} catch (error: any) {
  if (error.name === "OverwriteModelError") {
    Grocery = mongoose.models.Grocery
  } else {
    throw error
  }
}

export default Grocery

