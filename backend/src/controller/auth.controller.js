import userModel from "../models/user.model.js";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import foodPartnerModel from "../models/foodPartner.model.js";
import likeModel from "../models/like.model.js";
import storageService from "../services/file.storage.service.js";

const SESSION_TTL = "7d"; // Sign-in sessions expire after a week.
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // Keep the cookie lifetime in step with the token.

function sessionCookieOptions() { // Cross-site cookies need SameSite=None + Secure in production (frontend and API on different domains).
    const isProduction = process.env.NODE_ENV === "production";
    return { httpOnly: true, secure: isProduction, sameSite: isProduction ? "none" : "lax", path: "/" };
}

function setSessionCookie(res, token) { // Store the signed session token in a protected cookie.
    res.cookie("token", token, { ...sessionCookieOptions(), maxAge: SESSION_MAX_AGE_MS });
}

function clearSessionCookie(res) { // Clearing must use the same attributes the cookie was set with.
    res.clearCookie("token", sessionCookieOptions());
}

async function getUserLikes(req, res) { // Return this user's liked reel records for the profile page.
    const likes = await likeModel.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('food'); // Load liked foods newest first and replace IDs with food data.
    return res.json({ likedFoods: likes.filter((like) => like.food).map((like) => like.food) }); // Ignore deleted food records and return only usable reels.
} // Finish loading liked reels.

async function updateUserProfile(req, res) { // Save the editable name, bio, and optional photo for the signed-in user.
    try { // Catch storage and database errors so the client receives a useful response.
        const name = req.body.name?.trim(); // Remove extra spaces from the submitted name.
        const bio = req.body.bio?.trim() ?? req.user.bio ?? ''; // Keep the saved bio if the request omits it.
        if (!name) return res.status(400).json({ message: 'Name is required.' }); // Require a name before saving profile edits.
        if (name.length > 80) return res.status(400).json({ message: 'Name must be 80 characters or fewer.' }); // Keep names within the profile limit.
        if (bio.length > 300) return res.status(400).json({ message: 'Bio must be 300 characters or fewer.' }); // Keep bios within the profile limit.

        let profilePhoto = req.user.profilePhoto || ''; // Preserve the current photo when no replacement is uploaded.
        if (req.file) { // Upload only when the user selected a new profile image.
            const uploaded = await storageService.fileUpload(req.file.buffer, 'image'); // Store the image in Cloudinary's image resource type.
            profilePhoto = uploaded.secure_url; // Save the secure public URL returned by Cloudinary.
        } // Finish optional photo upload.
        req.user.fullName = name; // Update the user's display name.
        req.user.bio = bio; // Update the user's biography.
        req.user.profilePhoto = profilePhoto; // Update the user's photo URL.
        await req.user.save(); // Persist all profile edits in MongoDB.
        return res.json({ user: { id: req.user._id, name: req.user.fullName, email: req.user.email, bio: req.user.bio, profilePhoto: req.user.profilePhoto } }); // Return public profile fields without the password.
    } catch (error) { // Handle Cloudinary or MongoDB failures.
        console.error('[auth] profile update failed:', error.message); // Keep a concise server-side diagnostic.
        return res.status(500).json({ message: 'Could not update your profile.' }); // Tell the page the save failed.
    } // Finish profile update error handling.
} // Finish editing the user profile.

async function registerUser(req,res){

    try {
        console.info("[auth] user registration request received");

        const {fullName,email,password} = req.body;
        const checkUser = await userModel.findOne({email});

        if(checkUser){
            return res.status(400).json({
            message : "user already exist"})
        }

        const hashedPassword = await bcrypt.hash(password,10);

        const user = await userModel.create({
            fullName,
            email,
            password : hashedPassword
        })

        // console.log(user.fullName);
        
        const token = jwt.sign({
            id: user._id, // Identify the account stored in this signed-in session.
            role: 'user' // Prevent the session from being mistaken for a food partner.
        }, process.env.JWT_TOKEN, { expiresIn: SESSION_TTL });

        setSessionCookie(res, token);
        console.info("[auth] user registration succeeded");

        res.status(201).json({
            message:"user registered",
            user :{
                id:user._id,
                name:user.fullName,
                email:user.email
            },
            
        })
        
            
    } catch (error) {
            console.error("[auth] user registration failed:", {
                name: error.name,
                code: error.code ?? null
            });

            if (error.code === 11000) {
                return res.status(409).json({ message: "user already exist" });
            }

            return res.status(500).json({
                message: "unable to register user",
                ...(process.env.NODE_ENV !== "production" && {
                    diagnostic: {
                        name: error.name,
                        code: error.code ?? null
                    }
                })
            });
    }
   
}

async function loginUser(req,res){
    const {email,password} = req.body;

    const user  = await userModel.findOne({
        email
    })

    if(!user){
        return res.status(400).json({
            message:"user not found"
        })
    }

    const isPasswordValid = await bcrypt.compare(password,user.password)

    if(!isPasswordValid){
        return res.status(400).json({
            message:"invalid password"
        })
    }

    const token = jwt.sign({
        id:user._id,
        role: 'user' // Mark this login token as belonging to a user account.
    }, process.env.JWT_TOKEN, { expiresIn: SESSION_TTL })

    setSessionCookie(res, token);

    return res.status(200).json({
        message:"user logged in successfully",
        user :{
            id : user._id,
            name : user.fullName,
            email : user.email,
            // password : user.password
        }
    })
}

async function logoutUser(req,res) {
    clearSessionCookie(res);
    res.status(200).json({
        message:"user successfully logged out"
    })
}

async function foodPartnerRegister(req,res){

    const {name,email,password,address,phone,city} = req.body;

    const checkFoodPartner = await foodPartnerModel.findOne({
        email
    })

    if(checkFoodPartner){
        return res.status(400).json({
            message:"Food Partner account found"
        })
    }

    const hashedPassword = await bcrypt.hash(password,10);

    const foodPartner = await foodPartnerModel.create({
        name,
        email,
        password : hashedPassword,
        address,
        phone,
        city
    })

    const token = jwt.sign({
        id:foodPartner._id,
        role: 'foodPartner' // Mark this login token as belonging to a partner account.
    }, process.env.JWT_TOKEN, { expiresIn: SESSION_TTL });

    setSessionCookie(res, token);

    res.status(200).json({
        message:"food partner account has been created",
        foodPartner : {
            name : foodPartner.name,
            email: foodPartner.email,
            address : foodPartner.address,
            phone : foodPartner.phone,
            city : foodPartner.city
        }
    })

}

async function foodPartnerLogin(req,res){
    const {email,password} =req.body;

    const foodPartner = await foodPartnerModel.findOne({
        email
    })

    if(!foodPartner){
        return res.status(400).json({
            message:"food partner account not found"
        })
    }

    const isPasswordValid = await bcrypt.compare(password,foodPartner.password);

    if(!isPasswordValid){
        return res.status(400).json({
            message:"invalid password"
        })
    }
    
    const token = jwt.sign({
        id:foodPartner._id, // Identify the partner account stored in this session.
        role: 'foodPartner' // Prevent partner sessions from being treated as user sessions.
    }, process.env.JWT_TOKEN, { expiresIn: SESSION_TTL });

    setSessionCookie(res, token);

    res.status(200).json({
        message:"food partner account log in successfull",
        foodPartner : {
            id : foodPartner._id,
            name : foodPartner.name,
            email : foodPartner.email
        }
    })

}

async function foodPartnerLogout(req,res){
    
    clearSessionCookie(res);
    res.status(200).json({
        message:"food partner logged out successfully"
    })

}

export default {
    registerUser,
    loginUser,
    logoutUser,
    getUserLikes,
    updateUserProfile,
    foodPartnerRegister,
    foodPartnerLogin,
    foodPartnerLogout
}
