import express from "express";
import foodController from "../controller/food.controller.js";
import foodMiddleware from "../middlerware/food.middleware.js";
import multer from "multer";
import orderController from "../controller/order.controller.js"; // Connect customer order requests to order handlers.
import socialController from "../controller/social.controller.js"; // Connect reel comments, views, and ratings to their handlers.


const upload = multer({
    storage: multer.memoryStorage()
})

const router = express.Router();

// api ---> /api/food/      [protected];
router.post(
    "/",
    foodMiddleware.authFoodPartnerMiddleware,
    upload.single("video"),
    foodController.createFood
)

// get food item 

router.get(
    "/",
    foodController.getFood
)


router.post(
    "/like",
    foodMiddleware.authUserMiddleware,
    foodController.likeFood
)

router.post(
    "/save",
    foodMiddleware.authUserMiddleware,
    foodController.saveFood
)


router.get(
    "/save",
    foodMiddleware.authUserMiddleware,
    foodController.getSaveFood
)

router.post("/orders", foodMiddleware.authUserMiddleware, orderController.placeOrder); // Allow signed-in users to order food from a reel.
router.get("/orders", foodMiddleware.authUserMiddleware, orderController.getUserOrders); // Let users view their own order history.
router.patch("/orders/:orderId/review", foodMiddleware.authUserMiddleware, socialController.reviewCompletedOrder); // Let users review an order after completion.
router.get("/:foodId/comments", socialController.listComments); // Let visitors read saved comments on a reel.
router.post("/:foodId/comments", foodMiddleware.authUserMiddleware, socialController.addComment); // Let signed-in users add comments to a reel.
router.post("/:foodId/view", socialController.recordView); // Record a reel view for partner analytics.
router.get("/:foodId/reviews", socialController.listReviews); // Let visitors read customer ratings and reviews.

export default router;
