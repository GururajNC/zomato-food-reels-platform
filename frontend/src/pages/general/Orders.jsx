import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'; // Import React and hooks for the order history page.
import axios from 'axios'; // Send authenticated order requests to the backend.
import { Link } from 'react-router-dom'; // Provide navigation back to reels and profiles.
import BottomNav from '../../components/BottomNav.jsx'; // Keep the shared bottom navigation available.
import '../../styles/reels.css'; // Reuse the application's dark account styling.
import NotificationPanel from '../../components/NotificationPanel.jsx'; // Show live order-status notifications in the user's order history.

const API = `${API_URL}/api/food/orders`; // Keep customer order history on the food API.

function OrderReviewForm({ order, onSaved }) { // Let a customer review only a completed order.
  const [rating, setRating] = useState(order.rating || 5); // Preselect the saved rating or a five-star starting value.
  const [reviewText, setReviewText] = useState(order.reviewText || ''); // Restore any text the customer has already written.
  const [saving, setSaving] = useState(false); // Prevent repeated rating submissions.
  const [error, setError] = useState(''); // Show rating validation or API errors.
  const [message, setMessage] = useState(''); // Confirm that the rating was saved.

  async function saveReview(event) { // Submit the customer's rating and review text.
    event.preventDefault(); // Keep the order page in place while saving.
    setSaving(true); // Disable the submit button until the request finishes.
    setError(''); // Clear an earlier error before retrying.
    setMessage(''); // Clear an earlier success notice.
    try { // Save the review to the completed order.
      await axios.patch(`${API}/${order._id}/review`, { rating, reviewText }, { withCredentials: true }); // Ask the backend to validate ownership and completion.
      onSaved({ ...order, rating: Number(rating), reviewText }); // Update the displayed order and its review state.
      setMessage('Review saved. Thank you!'); // Confirm the review was stored.
    } catch (requestError) { // Explain why the review could not be saved.
      setError(requestError.response?.data?.message || 'Could not save your review.'); // Keep the form available for retry.
    } finally { // Always restore the review button.
      setSaving(false); // Re-enable the form after the API response.
    } // Finish review submission cleanup.
  } // Finish saving a customer review.

  return <form className="order-review-form" onSubmit={saveReview}> {/* Render a review form only for completed orders. */}
    <h3>{order.rating ? 'Update your review' : 'Rate this food'}</h3> {/* Explain whether this is a first rating or an edit. */}
    <label>Rating<select value={rating} onChange={(event) => setRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{'★'.repeat(stars)} ({stars})</option>)}</select></label> {/* Let the user select one to five stars. */}
    <label>Review<textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} maxLength={1000} placeholder="How was the food?" /></label> {/* Collect optional feedback text. */}
    {error && <p className="order-error" role="alert">{error}</p>}{/* Show validation and network errors. */}
    {message && <p className="profile-notice" role="status">{message}</p>}{/* Show a successful save confirmation. */}
    <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save review'}</button>{/* Submit the rating and review. */}
  </form>; // Return the completed-order review form.
} // Finish the customer review form.

export default function Orders() { // Render the signed-in user's orders and their latest status.
  const [orders, setOrders] = useState([]); // Store the order records returned for this user.
  const [loading, setLoading] = useState(true); // Show progress while the order history is fetched.
  const [error, setError] = useState(''); // Display API or sign-in errors on the page.

  useEffect(() => { // Load this user's order history when the page opens.
    axios.get(API, { withCredentials: true }) // Send the auth cookie so the API filters by this user.
      .then(({ data }) => setOrders(Array.isArray(data.orders) ? data.orders : [])) // Store valid order records.
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load orders. Please sign in and try again.')) // Explain a failed order-history request.
      .finally(() => setLoading(false)); // End loading after success or failure.
  }, []); // Fetch once per page visit.

  return <main className="account-page account-page-wide"> {/* Use the shared account-page layout for order history. */}
    <section className="account-card account-card-wide"> {/* Center the order list in the page. */}
      <Link className="account-back" to="/">← Back to reels</Link> {/* Return to the food feed. */}
      <h1>My orders</h1> {/* Label the customer's order history. */}
      <NotificationPanel role="user" />{/* Poll for partner status changes and let the user clear notices. */}
      {loading ? <p>Loading your orders…</p> : error ? <p role="alert">{error} <Link to="/user/login">Sign in</Link></p> : orders.length === 0 ? <p className="profile-muted">No orders yet. Order a food reel to see it here.</p> : <div className="customer-order-list">{/* Show a helpful empty state or each saved order. */}
        {orders.map((order) => <article className="customer-order-card" key={order._id}> {/* Keep every order's details and status together. */}
          <div className="customer-order-heading"><div><h2>{order.itemName}</h2><p>{order.foodPartner?.name || 'Food partner'}{order.foodPartner?.city ? ` · ${order.foodPartner.city}` : ''}</p></div><strong className={`order-status status-${order.status}`}>{order.status.replaceAll('_', ' ')}</strong></div> {/* Show the item, partner, and current status. */}
          <p>Quantity: {order.quantity}</p> {/* Show how many portions were ordered. */}
          <p>Delivery to: {order.deliveryAddress}</p> {/* Confirm the saved delivery location. */}
          <p>Phone: {order.phone}</p> {/* Show the contact number attached to this order. */}
          {order.note && <p>Note: {order.note}</p>}{/* Show optional delivery instructions when present. */}
          <p className="order-total">{order.amount === null ? 'Partner will confirm the price' : `Total: ₹${order.amount}`}</p>{/* Show the calculated total or mark it for partner confirmation. */}
          <small>Placed {new Date(order.createdAt).toLocaleString()}</small> {/* Show when this order was placed. */}
          {order.status === 'completed' && <OrderReviewForm order={order} onSaved={(updatedOrder) => setOrders((current) => current.map((item) => item._id === order._id ? updatedOrder : item))} />}{/* Let users review food only after fulfillment. */}
        </article>)} {/* Finish the customer's order cards. */}
      </div>} {/* Finish loading, error, empty, or populated states. */}
    </section> {/* Finish the order history card. */}
    <BottomNav />{/* Keep Home, Saved, and Profile destinations available. */}
  </main>; // Return the complete order-history page.
} // Finish the order-history component.
