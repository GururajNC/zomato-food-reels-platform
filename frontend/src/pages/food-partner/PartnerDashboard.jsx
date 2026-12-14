import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'; // Import React hooks for loading dashboard analytics.
import axios from 'axios'; // Fetch account-specific statistics from the protected API.

export default function PartnerDashboard() { // Summarize reel reach, engagement, followers, and orders for a partner.
  const [stats, setStats] = useState(null); // Store the aggregate metrics returned by MongoDB.
  const [error, setError] = useState(''); // Show a readable analytics loading error.

  useEffect(() => { // Load partner statistics when the studio opens.
    axios.get(`${API_URL}/api/food-partner/dashboard`, { withCredentials: true }) // Authenticate and request only this partner's stats.
      .then(({ data }) => setStats(data.stats)) // Display the returned reel and order totals.
      .catch(() => setError('Partner stats are unavailable until the backend connects.')) // Explain why analytics are missing.
  }, []); // Fetch the current totals once per studio visit.

  const cards = [ // Keep metric labels next to their corresponding values.
    ['Reels', stats?.reels ?? '—'], // Show how many food reels this partner posted.
    ['Views', stats?.views ?? '—'], // Show the total reel views recorded.
    ['Likes', stats?.likes ?? '—'], // Show total reel likes.
    ['Rating', stats ? `${Number(stats.averageRating).toFixed(1)} ★` : '—'], // Show the average rating across partner food items.
    ['Followers', stats?.followers ?? '—'], // Show users following this partner.
    ['Orders', stats?.orders ?? '—'], // Show all incoming orders.
    ['Completed', stats?.completedOrders ?? '—'], // Show successfully delivered orders.
  ]; // Finish the dashboard metric definitions.

  return <section className="partner-dashboard"> {/* Group partner metrics into a compact studio dashboard. */}
    <h2>Partner dashboard</h2> {/* Label the business analytics area. */}
    {error && <p className="profile-muted" role="status">{error}</p>}{/* Keep analytics failures visible without blocking order management. */}
    <div className="partner-dashboard-grid">{cards.map(([label, value]) => <article className="partner-stat-card" key={label}><strong>{value}</strong><span>{label}</span></article>)}</div>{/* Render a responsive metric card for each total. */}
  </section>; // Return the partner dashboard metrics.
} // Finish the dashboard component.
