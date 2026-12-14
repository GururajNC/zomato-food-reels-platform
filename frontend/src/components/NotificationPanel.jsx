import { API_URL } from '../config.js'; // Backend base URL, configurable per environment.
import React, { useCallback, useEffect, useState } from 'react'; // Import React hooks for notification polling and updates.
import axios from 'axios'; // Load notifications and mark them read through the API.

export default function NotificationPanel({ role }) { // Show order notifications for either a user or food partner.
  const [notifications, setNotifications] = useState([]); // Keep the most recent notifications for this account.
  const [unreadCount, setUnreadCount] = useState(0); // Show how many notifications still need attention.
  const [error, setError] = useState(''); // Explain notification errors without hiding the order page.
  const endpoint = `${API_URL}/api/notifications/${role}`; // Choose the protected route for this account role.

  const loadNotifications = useCallback(async () => { // Fetch the latest notifications for this account.
    try { // Update the notification panel when the backend is available.
      const { data } = await axios.get(endpoint, { withCredentials: true }); // Authenticate and request this account's notices.
      setNotifications(data.notifications || []); // Replace the current list with the latest records.
      setUnreadCount(data.unreadCount || 0); // Update the badge count from the server.
      setError(''); // Clear a previous error after a successful refresh.
    } catch { // Keep a transient backend issue from breaking the surrounding page.
      setError('Notifications are temporarily unavailable.'); // Display a short retryable status.
    } // Finish notification loading.
  }, [endpoint]); // Recreate the loader only when the account role changes.

  useEffect(() => { // Fetch notices now and poll so order updates arrive without a manual refresh.
    const firstLoad = setTimeout(loadNotifications, 0); // Load after the component mounts and its initial render completes.
    const timer = setInterval(loadNotifications, 15000); // Refresh every fifteen seconds for order updates.
    return () => { clearTimeout(firstLoad); clearInterval(timer); }; // Stop all scheduled requests when the panel unmounts.
  }, [loadNotifications]); // Restart polling only if the role-specific loader changes.

  async function markRead(id) { // Mark one notification as read for the current role.
    try { // Persist the read state and update the local badge.
      await axios.patch(`${endpoint}/${id}/read`, {}, { withCredentials: true }); // Ask the API to update only this account's notice.
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, read: true } : item)); // Show the notice as read immediately.
      setUnreadCount((current) => Math.max(0, current - 1)); // Decrement the unread badge without going below zero.
    } catch { // Keep the notification unread when the API update fails.
      setError('Could not mark this notification as read.'); // Let the user retry later.
    } // Finish marking a notification read.
  } // Finish notification read handling.

  return <section className="notification-panel"> {/* Place a compact inbox above order content. */}
    <h2>Notifications <span>{unreadCount} unread</span></h2> {/* Display the current unread count. */}
    {error && <p className="profile-muted" role="status">{error}</p>}{/* Show API status without removing saved notices. */}
    {notifications.length === 0 ? <p className="profile-muted">No order notifications yet.</p> : notifications.map((item) => <article className={`notification-item ${item.read ? 'read' : 'unread'}`} key={item._id}><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small>{!item.read && <button onClick={() => markRead(item._id)}>Mark read</button>}</article>)}{/* Render each notice and its read action. */}
  </section>; // Return the account's notification inbox.
} // Finish the shared notification panel.
