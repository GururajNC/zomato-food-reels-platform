import express from "express"
import foodPatnerController from "../controller/food.partner.controller.js";
import foodMiddleware from "../middlerware/food.middleware.js"; // Protect follow actions with user authentication.
import orderController from "../controller/order.controller.js"; // Connect partner order management to order handlers.
import partnerDashboardController from "../controller/food.partner.controller.js"; // Reuse the partner controller for dashboard analytics.

const router=express.Router();

router.get("/follow-status/:id", foodMiddleware.authUserMiddleware, foodPatnerController.getFollowStatus); // Let a user see whether they follow a partner.
router.get("/followers/:id", foodPatnerController.getFollowerCount); // Let every reel display its partner's follower total.
router.post("/follow/:id", foodMiddleware.authUserMiddleware, foodPatnerController.toggleFollow); // Let a user follow or unfollow a partner.
router.get("/orders", foodMiddleware.authFoodPartnerMiddleware, orderController.getPartnerOrders); // Let partners see orders assigned to their account.
router.patch("/orders/:id/status", foodMiddleware.authFoodPartnerMiddleware, orderController.updatePartnerOrder); // Let partners update their order status.
router.get("/dashboard", foodMiddleware.authFoodPartnerMiddleware, partnerDashboardController.getDashboardStats); // Let partners view their private business metrics.


// api -- >get  api/food-partner/:id

router.get(
    "/:id",
    foodPatnerController.getFoodPatnerById
)



export default router;
