import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'; // Import React and hooks for incoming-order state.
import axios from 'axios'; // Load orders and update status through the partner API.
import NotificationPanel from '../../components/NotificationPanel.jsx'; // Show new-order notifications in the partner's inbox.

const API = `${API_URL}/api/food-partner/orders`; // Keep partner order actions on their protected API route.
const NEXT_STATUSES = ['accepted', 'preparing', 'out_for_delivery', 'completed', 'rejected']; // List statuses a partner may choose.

export default function PartnerOrders() { // Render and manage incoming orders for the signed-in partner.
  const [orders, setOrders] = useState([]); // Store orders owned by this partner.
  const [loading, setLoading] = useState(true); // Show progress while fetching the partner inbox.
  const [error, setError] = useState(''); // Display order-fetch and update errors.
  const [selected, setSelected] = useState({}); // Keep a separate proposed status for each order.
  const [savingId, setSavingId] = useState(''); // Disable the update button for the order currently being saved.

  useEffect(() => { // Load incoming orders when the partner workspace opens.
    const refreshOrders = () => { // Refresh the inbox so newly placed orders arrive without a page reload.
      axios.get(API, { withCredentials: true }) // Send the partner cookie so orders are scoped to its account.
        .then(({ data }) => { setOrders(Array.isArray(data.orders) ? data.orders : []); setError(''); }) // Store the current orders and clear old errors.
        .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load incoming orders.')) // Explain access or database errors.
        .finally(() => setLoading(false)); // Finish the initial loading state.
    }; // Finish the reusable order refresh function.
    const initialLoad = setTimeout(refreshOrders, 0); // Load after the partner inbox first renders.
    const refreshTimer = setInterval(refreshOrders, 15000); // Check for new orders every fifteen seconds.
    return () => { clearTimeout(initialLoad); clearInterval(refreshTimer); }; // Stop scheduled refreshes when the studio closes.
  }, []); // Fetch the inbox once per studio visit.

  async function updateStatus(orderId) { // Save a new lifecycle status for one incoming order.
    const status = selected[orderId]; // Read the choice made in that order's dropdown.
    if (!status) return; // Ignore updates until the partner chooses a status.
    setSavingId(orderId); // Disable only this order's update control while saving.
    setError(''); // Clear an earlier error before retrying.
    try { // Send the status change and update the matching order card.
      const { data } = await axios.patch(`${API}/${orderId}/status`, { status }, { withCredentials: true }); // Ask the server to update this partner-owned order.
      setOrders((current) => current.map((order) => order._id === orderId ? data.order : order)); // Display the server-confirmed status.
      setSelected((current) => ({ ...current, [orderId]: '' })); // Clear the dropdown choice after a successful update.
    } catch (requestError) { // Handle a failed status update.
      setError(requestError.response?.data?.message || 'Could not update this order.'); // Show the partner a readable error.
    } finally { // Always release the update button.
      setSavingId(''); // Re-enable the controls when the request ends.
    } // Finish status update cleanup.
  } // Finish changing an order status.

  return <section className="partner-orders-panel"> {/* Add an order inbox to the food partner's studio. */}
    <NotificationPanel role="partner" />{/* Poll for incoming customer orders while the studio stays open. */}
    <h2>Incoming orders <span>{orders.filter((order) => !['completed', 'rejected', 'cancelled'].includes(order.status)).length}</span></h2> {/* Count orders that still need attention. */}
    {loading ? <p>Loading incoming orders…</p> : error && orders.length === 0 ? <p role="alert">{error}</p> : orders.length === 0 ? <p className="profile-muted">New customer orders will appear here.</p> : <div className="partner-order-list">{/* Show the inbox or an empty message. */}
      {orders.map((order) => <article className="partner-order-card" key={order._id}> {/* Display each customer's order separately. */}
        <div className="customer-order-heading"><div><h3>{order.itemName} × {order.quantity}</h3><p>{order.user?.fullName || 'Customer'} · {order.phone}</p></div><strong className={`order-status status-${order.status}`}>{order.status.replaceAll('_', ' ')}</strong></div> {/* Show the food, quantity, customer, phone, and status. */}
        <p><strong>Deliver to:</strong> {order.deliveryAddress}</p> {/* Give the partner the delivery address. */}
        {order.note && <p><strong>Note:</strong> {order.note}</p>}{/* Include customer instructions when they added a note. */}
        <p className="order-total">{order.amount === null ? 'Confirm price with customer' : `Total: ₹${order.amount}`}</p>{/* Show the order total or flag that the price needs confirmation. */}
        <small>{new Date(order.createdAt).toLocaleString()}</small> {/* Show when the customer placed this order. */}
        {!['completed', 'rejected', 'cancelled'].includes(order.status) && <div className="partner-order-actions">{/* Allow updates until an order reaches a terminal status. */}
          <select aria-label={`Update ${order.itemName} order status`} value={selected[order._id] || ''} onChange={(event) => setSelected((current) => ({ ...current, [order._id]: event.target.value }))}>{/* Pick the next status for this order. */}
            <option value="">Update status…</option>{/* Make the partner choose a status explicitly. */}
            {NEXT_STATUSES.map((status) => <option value={status} key={status}>{status.replaceAll('_', ' ')}</option>)}{/* Provide the statuses supported by the API. */}
          </select>{/* Finish the status dropdown. */}
          <button className="btn" disabled={!selected[order._id] || savingId === order._id} onClick={() => updateStatus(order._id)}>{savingId === order._id ? 'Saving…' : 'Update order'}</button>{/* Persist the selected status. */}
        </div>}{/* Finish order status actions. */}
      </article>)}{/* Finish the partner's order cards. */}
    </div>} {/* Finish loading, error, empty, or populated inbox states. */}
    {error && orders.length > 0 && <p className="order-error" role="alert">{error}</p>}{/* Keep update errors visible above the inbox. */}
  </section>; // Return the partner's incoming order panel.
} // Finish the partner order inbox.
