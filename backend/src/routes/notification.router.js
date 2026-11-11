import express from 'express'; // Build routes for in-app notification reads.
import notificationController from '../controller/notification.controller.js'; // Handle notification queries and read markers.
import foodMiddleware from '../middlerware/food.middleware.js'; // Authenticate recipients by account role.

const router = express.Router(); // Keep notification endpoints grouped together.

router.get('/user', foodMiddleware.authUserMiddleware, notificationController.getUserNotifications); // Return notifications for the signed-in user.
router.patch('/user/:id/read', foodMiddleware.authUserMiddleware, notificationController.markUserNotificationRead); // Mark only this user's notification as read.
router.get('/partner', foodMiddleware.authFoodPartnerMiddleware, notificationController.getPartnerNotifications); // Return notifications for the signed-in partner.
router.patch('/partner/:id/read', foodMiddleware.authFoodPartnerMiddleware, notificationController.markPartnerNotificationRead); // Mark only this partner's notification as read.

export default router; // Export the notification API routes for the app.
