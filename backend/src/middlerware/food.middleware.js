import  jwt  from "jsonwebtoken";
import userModel from "../models/user.model.js"
import foodPartnerModel from "../models/foodPartner.model.js";

async function authFoodPartnerMiddleware(req, res, next){

    const token = req.cookies.token;

    if (!token){
        return res.status(401).json({
            message : "please login first"
        })
    }

    try {
        const decode = jwt.verify(token,process.env.JWT_TOKEN);

        if (decode.role !== 'foodPartner') return res.status(403).json({ message: "food partner account required" }); // Require a partner-role token before looking up a partner ID.

        const foodPartner = await foodPartnerModel.findById(decode.id);

        if (!foodPartner) {
            return res.status(401).json({ message: "food partner account not found" });
        }

        req.foodPartner = foodPartner;

        next();
        
    } catch (error) {
        res.status(401).json({
            message : "INVALID TOKEN "
        })
    }
    
    
}

async function authUserMiddleware(req,res,next){
    const token=req.cookies.token;

    if(!token){
        return res.status(401).json({
            message:'user not found'
        })
    }

    try {
        const decode = jwt.verify(token,process.env.JWT_TOKEN);

        if (decode.role !== 'user') return res.status(403).json({ message: "user account required" }); // Require a user-role token before looking up a user ID.

        const user= await userModel.findById(decode.id);

        if (!user) {
            return res.status(401).json({ message: "user account not found" });
        }

        req.user=user;

        next();

    } catch (error) {

        res.status(401).json({
            message : "invalid token"
        })
        
    }
}


export default {
    authFoodPartnerMiddleware,
    authUserMiddleware
}
