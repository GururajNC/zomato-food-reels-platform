import mongoose from 'mongoose'

const userSchema = mongoose.Schema({
    fullName : {
        type : String,
        require: true
    },
    email :{
        type: String,
        require : true,
        unique : true
    },
    profilePhoto: { type: String, default: '' }, // Store the user's Cloudinary profile image URL.
    bio: { type: String, default: '', maxlength: 300 }, // Store a short editable profile biography.
    password : {
        type :String
    }
},{
    timestamps : true
})

const userModel = mongoose.model("user",userSchema);

export default userModel;
