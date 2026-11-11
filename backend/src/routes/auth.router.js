import express from "express"
import authController from "../controller/auth.controller.js";
import foodMiddleware from "../middlerware/food.middleware.js";
import multer from "multer";

const profileUpload = multer({ // Configure safe in-memory handling for a single profile image.
    storage: multer.memoryStorage(), // Keep upload bytes in memory until they are sent to Cloudinary.
    limits: { fileSize: 5 * 1024 * 1024 }, // Limit profile photos to five megabytes.
    fileFilter: (req, file, callback) => { // Reject non-image file types before upload.
        if (file.mimetype.startsWith('image/')) return callback(null, true); // Accept files the browser identifies as images.
        return callback(new Error('Profile photo must be an image.')); // Explain why a non-image was rejected.
    } // Finish the image type filter.
}); // Finish profile image upload configuration.

const router =  express.Router();

router.post("/user/register",authController.registerUser)
router.post("/user/login",authController.loginUser)
router.get("/user/logout",authController.logoutUser) 
router.get("/user/me", foodMiddleware.authUserMiddleware, (req, res) => {
    res.json({ user: { id: req.user._id, name: req.user.fullName, email: req.user.email, bio: req.user.bio || '', profilePhoto: req.user.profilePhoto || '' } });
})
router.patch("/user/profile", foodMiddleware.authUserMiddleware, profileUpload.single('photo'), authController.updateUserProfile) // Save name, bio, and optional image for the current user.
router.get("/user/likes", foodMiddleware.authUserMiddleware, authController.getUserLikes) // Load the current user's liked reels.
router.get("/foodpartner/me", foodMiddleware.authFoodPartnerMiddleware, (req, res) => { // Identify a signed-in partner without exposing its password.
    res.json({ foodPartner: { id: req.foodPartner._id, name: req.foodPartner.name, email: req.foodPartner.email } }); // Return only public partner fields.
})
router.post("/foodpartner/register",authController.foodPartnerRegister)
router.post("/foodpartner/login",authController.foodPartnerLogin)
router.get("/foodpartner/logout",authController.foodPartnerLogout)

export default router;
