import notificationModel from '../models/notification.model.js'; // Load the saved notifications for each account type.

async function getUserNotifications(req, res) { // Return notifications addressed to the signed-in user.
  try { // Handle database failures without breaking the orders page.
    const notifications = await notificationModel.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50); // Load the latest customer notifications.
    return res.json({ notifications, unreadCount: notifications.filter((item) => !item.read).length }); // Return the list and current unread total.
  } catch (error) { // Handle an unavailable notifications collection.
    console.error('[notifications] loading user notifications failed:', error.message); // Log the internal cause.
    return res.status(500).json({ message: 'Could not load notifications.' }); // Return a safe API error.
  } // Finish customer notification error handling.
} // Finish loading user notifications.

async function getPartnerNotifications(req, res) { // Return notifications addressed to the signed-in food partner.
  try { // Handle database failures without breaking the partner studio.
    const notifications = await notificationModel.find({ foodPartner: req.foodPartner._id }).sort({ createdAt: -1 }).limit(50); // Load the latest partner notifications.
    return res.json({ notifications, unreadCount: notifications.filter((item) => !item.read).length }); // Return the list and current unread total.
  } catch (error) { // Handle an unavailable notifications collection.
    console.error('[notifications] loading partner notifications failed:', error.message); // Log the internal cause.
    return res.status(500).json({ message: 'Could not load notifications.' }); // Return a safe API error.
  } // Finish partner notification error handling.
} // Finish loading partner notifications.

async function markUserNotificationRead(req, res) { // Mark a notification read only when it belongs to this user.
  const notification = await notificationModel.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: { read: true } }, { new: true }); // Scope the update to the authenticated user.
  if (!notification) return res.status(404).json({ message: 'Notification not found.' }); // Avoid revealing another user's notifications.
  return res.json({ notification }); // Return the updated read state.
} // Finish marking a user notification as read.

async function markPartnerNotificationRead(req, res) { // Mark a notification read only when it belongs to this partner.
  const notification = await notificationModel.findOneAndUpdate({ _id: req.params.id, foodPartner: req.foodPartner._id }, { $set: { read: true } }, { new: true }); // Scope the update to the authenticated partner.
  if (!notification) return res.status(404).json({ message: 'Notification not found.' }); // Avoid revealing another partner's notifications.
  return res.json({ notification }); // Return the updated read state.
} // Finish marking a partner notification as read.

export default { getUserNotifications, getPartnerNotifications, markUserNotificationRead, markPartnerNotificationRead }; // Export handlers for protected routes.
