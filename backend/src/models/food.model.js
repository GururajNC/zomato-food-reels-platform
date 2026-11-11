import mongoose from "mongoose";

const foodSchema = new mongoose.Schema({
    name : {
        type:String,
        required:true
    },

    video : {
        type:String,
        required : true
    },

    description : {
        type:String
    },
    price: { type: Number, min: 0, default: null }, // Store the partner's listed price for calculating order totals.
    foodPartner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "foodPartner"
    },
    likeCount :{
        type:Number,
        default : 0
    },
    saveCount :{
        type:Number,
        default :0
    },
    commentsCount: {
        type: Number,
        default: 0
    },
    viewsCount: { type: Number, default: 0 }, // Count reel plays for partner analytics.
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 }, // Cache the average customer rating for this food item.
    ratingCount: { type: Number, default: 0, min: 0 } // Cache how many completed orders reviewed this food item.
},{
    timestamps : true
})

const foodModel = mongoose.model("food",foodSchema);

export default foodModel;
