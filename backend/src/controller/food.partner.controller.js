import foodPartnerModel from "../models/foodPartner.model.js";
import foodModel from "../models/food.model.js";
import partnerFollowModel from "../models/partnerFollow.model.js"; // Read and change persistent partner follow records.
import orderModel from "../models/order.model.js"; // Count partner orders for analytics.

async function getDashboardStats(req, res) { // Summarize the signed-in partner's reels, engagement, and order volume.
    try { // Keep dashboard failures from producing an unhandled server error.
        const [foodStats] = await foodModel.aggregate([ // Sum reel counts and engagement across this partner's items.
            { $match: { foodPartner: req.foodPartner._id } }, // Restrict analytics to the authenticated partner.
            { $group: { _id: null, reelCount: { $sum: 1 }, views: { $sum: '$viewsCount' }, likes: { $sum: '$likeCount' }, ratings: { $sum: '$ratingCount' }, ratingPoints: { $sum: { $multiply: ['$ratingAverage', '$ratingCount'] } } } }, // Calculate reel totals and weighted rating points.
        ]); // Finish the reel analytics query.
        const [followers, orderCount, openOrders, completedOrders] = await Promise.all([ // Count followers and split orders by status concurrently.
            partnerFollowModel.countDocuments({ foodPartner: req.foodPartner._id }), // Count users following the partner.
            orderModel.countDocuments({ foodPartner: req.foodPartner._id }), // Count all orders received.
            orderModel.countDocuments({ foodPartner: req.foodPartner._id, status: { $in: ['placed', 'accepted', 'preparing', 'out_for_delivery'] } }), // Count orders still in progress.
            orderModel.countDocuments({ foodPartner: req.foodPartner._id, status: 'completed' }), // Count successfully completed orders.
        ]); // Finish concurrent dashboard totals.
        return res.json({ stats: { reels: foodStats?.reelCount || 0, views: foodStats?.views || 0, likes: foodStats?.likes || 0, ratings: foodStats?.ratings || 0, averageRating: foodStats?.ratings ? foodStats.ratingPoints / foodStats.ratings : 0, followers, orders: orderCount, openOrders, completedOrders } }); // Return a zero-filled dashboard for new partners too.
    } catch (error) { // Handle database aggregation and count errors.
        console.error('[partner-dashboard] stats failed:', error.message); // Keep the server-side cause in logs.
        return res.status(500).json({ message: 'Could not load partner stats.' }); // Send a readable dashboard error.
    } // Finish dashboard error handling.
} // Finish loading partner dashboard stats.

async function getFollowStatus(req, res) { // Return whether this signed-in user follows a partner.
    const foodPartner = await foodPartnerModel.findById(req.params.id).select('_id'); // Confirm that the requested partner exists.
    if (!foodPartner) return res.status(404).json({ message: "food partner not found" }); // Stop if the profile does not exist.
    const follows = await partnerFollowModel.exists({ user: req.user._id, foodPartner: foodPartner._id }); // Check this user's follow record.
    const followersCount = await partnerFollowModel.countDocuments({ foodPartner: foodPartner._id }); // Count all users following the partner.
    return res.json({ following: Boolean(follows), followersCount }); // Send the button state and current count.
}

async function getFollowerCount(req, res) { // Return the public follower total for a reel's partner.
    const foodPartner = await foodPartnerModel.findById(req.params.id).select('_id'); // Check that the partner ID belongs to an account.
    if (!foodPartner) return res.status(404).json({ message: "food partner not found" }); // Reject reels with invalid partner IDs.
    const followersCount = await partnerFollowModel.countDocuments({ foodPartner: foodPartner._id }); // Count persisted user follows.
    return res.json({ followersCount }); // Return the public count without requiring a login.
}

async function toggleFollow(req, res) { // Follow or unfollow the requested food partner.
    const foodPartner = await foodPartnerModel.findById(req.params.id).select('_id'); // Confirm the target partner exists.
    if (!foodPartner) return res.status(404).json({ message: "food partner not found" }); // Return a clear error for an invalid ID.
    const existingFollow = await partnerFollowModel.findOne({ user: req.user._id, foodPartner: foodPartner._id }); // Find the current user's follow record.
    if (existingFollow) await existingFollow.deleteOne(); // Remove the record to unfollow.
    else await partnerFollowModel.create({ user: req.user._id, foodPartner: foodPartner._id }); // Create a record to follow.
    const followersCount = await partnerFollowModel.countDocuments({ foodPartner: foodPartner._id }); // Recount after the change.
    return res.json({ following: !existingFollow, followersCount }); // Return the new state and updated count.
}


async function getFoodPatnerById(req,res){

    const getPartner = req.params.id
    console.log(getPartner);

    const foodPartner= await foodPartnerModel.findById(getPartner).select('-password'); // Load public partner details without exposing the password hash.

    if(!foodPartner){
        return res.status(404).json({
            message:"food partner not found"
        })
    }
    const foodItemsByFoodPartner = await foodModel.find({ foodPartner: foodPartner._id }).sort({ createdAt: -1 }); // Load this partner's reels newest first.
    const followersCount = await partnerFollowModel.countDocuments({ foodPartner: foodPartner._id }); // Calculate the partner's real follower count.
    // console.log(foodItemsByFoodPartner)
    res.status(200).json({
        message:" profile extracted",
        foodPartner :{
            ...foodPartner.toObject(),
            foodItems : foodItemsByFoodPartner, // Include reels for the partner profile grid.
            followersCount // Include the persistent follower total.
        }
    })
}

export default {
    getFoodPatnerById, // Keep the public partner profile endpoint available.
    getDashboardStats, // Expose private analytics to the signed-in partner.
    getFollowStatus, // Expose the signed-in user's follow state.
    getFollowerCount, // Expose the public follower count for reel buttons.
    toggleFollow // Expose the follow and unfollow action.
}
