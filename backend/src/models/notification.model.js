import mongoose from 'mongoose'; // Load Mongoose to persist in-app notifications.

const notificationSchema = new mongoose.Schema({ // Define notifications for either a user or partner account.
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', default: null }, // Target a customer when an order status changes.
  foodPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'foodPartner', default: null }, // Target a partner when a user places an order.
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'order', required: true }, // Link the notification to the related order.
  message: { type: String, required: true, maxlength: 300 }, // Store the short text shown in the notification panel.
  read: { type: Boolean, default: false }, // Track whether the recipient has opened the notification.
}, { timestamps: true }); // Store when the notification was created.

notificationSchema.index({ user: 1, read: 1, createdAt: -1 }); // Speed up unread customer notification lookups.
notificationSchema.index({ foodPartner: 1, read: 1, createdAt: -1 }); // Speed up unread partner notification lookups.

export default mongoose.model('notification', notificationSchema); // Export the MongoDB notification collection model.
