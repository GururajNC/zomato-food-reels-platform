import React from 'react'; // Import React for the shared navigation component.
import { Link, useLocation } from 'react-router-dom'; // Use app links and detect the active page.
import '../styles/reels.css'; // Load the bottom navigation styles.

export default function BottomNav({ profileTo = '/user/profile' }) { // Render three evenly spaced destinations and allow partner profile routing.
  const { pathname } = useLocation(); // Read the current route for accessible active labels.
  const links = [ // Define the three primary destinations in one place.
    { to: '/', label: 'Home', icon: '⌂' }, // Return to the vertical reel feed.
    { to: '/saved', label: 'Saved', icon: '▣' }, // Open the user's saved reels.
    { to: profileTo, label: 'Profile', icon: '◉' }, // Open the signed-in account's profile destination.
  ]; // Finish the shared navigation entries.

  return <nav className="bottom-nav" aria-label="Main navigation"> {/* Keep primary destinations reachable at the bottom. */}
    {links.map((link) => <Link key={link.to} to={link.to} className={`nav-btn ${pathname === link.to ? 'active' : ''}`}> {/* Give every item the same width. */}
      <span className="nav-icon" aria-hidden="true">{link.icon}</span> {/* Show a compact icon for the destination. */}
      <span className="nav-label">{link.label}</span> {/* Keep the destination name visible. */}
    </Link>)} {/* Render all destinations with equal spacing. */}
  </nav>; // Return the fixed bottom navigation bar.
} // Finish the shared navigation component.
