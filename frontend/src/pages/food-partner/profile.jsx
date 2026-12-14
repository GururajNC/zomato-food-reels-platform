import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'; // Import React and state hooks for the partner profile.
import '../../styles/them.css'; // Keep the existing partner profile theme.
import '../../styles/reels.css'; // Reuse the shared app navigation and reel cards.
import { Link, useNavigate, useParams } from 'react-router-dom'; // Read the partner ID and navigate to user sign in.
import axios from 'axios'; // Load partner data and send follow actions.
import BottomNav from '../../components/BottomNav.jsx'; // Show Home, Saved, and Profile at the bottom.

const Profile = () => { // Render a food partner's public profile and reels.
  const { id } = useParams(); // Read the partner ID from the current URL.
  const navigate = useNavigate(); // Send visitors to user sign in when they try to follow.
  const [profile, setProfile] = useState(null); // Store public partner details and follower count.
  const [videos, setVideos] = useState([]); // Store this partner's published reels.
  const [following, setFollowing] = useState(false); // Store whether the current user follows this partner.
  const [loadedId, setLoadedId] = useState(null); // Track which partner ID has finished loading.
  const [error, setError] = useState(''); // Show readable errors instead of a blank profile.

  useEffect(() => { // Load the partner profile and this user's follow state.
    Promise.all([ // Load partner details and follow state together.
      axios.get(`${API_URL}/api/food-partner/${id}`, { withCredentials: true }), // Fetch profile details and reels.
      axios.get(`${API_URL}/api/food-partner/follow-status/${id}`, { withCredentials: true }).catch(() => null), // Check follow state when a user is signed in.
    ]).then(([profileResponse, followResponse]) => { // Apply both API results to the page.
      const partner = profileResponse.data.foodPartner; // Extract the public partner record.
      setProfile(partner); // Display name, address, and follower count.
      setVideos(Array.isArray(partner.foodItems) ? partner.foodItems : []); // Safely display the partner's reels.
      setFollowing(Boolean(followResponse?.data.following)); // Keep the follow button in sync with the server.
      setError(''); // Clear an old error after successful loading.
    }).catch(() => setError('This partner profile could not be loaded. Please try again.')) // Explain profile load errors.
      .finally(() => setLoadedId(id)); // Mark this profile ID complete after both requests finish.
  }, [id]); // Reload whenever the profile URL changes.

  async function handleFollow() { // Toggle following for the displayed food partner.
    try { // Send the follow request using the current user session.
      const { data } = await axios.post(`${API_URL}/api/food-partner/follow/${id}`, {}, { withCredentials: true }); // Toggle the saved follow record.
      setFollowing(data.following); // Update the button label.
      setProfile((current) => ({ ...current, followersCount: data.followersCount })); // Update the follower count from the server.
    } catch { // Handle visitors without a user login or a failed request.
      navigate('/user/login'); // Ask the visitor to sign in as a user before following.
    } // Finish follow action handling.
  } // Finish the follow button action.

  return <main className="partner-profile-page"> {/* Use a responsive page wrapper around partner details. */}
    <section className="partner-profile-card"> {/* Group partner details and stats as one profile header. */}
      <Link className="account-back" to="/">← Back to reels</Link> {/* Keep the reel feed one tap away. */}
      {loadedId !== id ? <p>Loading partner profile…</p> : error ? <p role="alert">{error}</p> : <>{/* Show the profile only after the API responds. */}
        <div className="partner-profile-heading"> {/* Lay out the avatar beside business identity and stats. */}
          <div className="partner-avatar" aria-hidden="true">{profile?.name?.slice(0, 1).toUpperCase() || '🍽️'}</div> {/* Use the business initial as its avatar. */}
          <div className="partner-profile-info"> {/* Show partner name and address. */}
            <h1>{profile?.name}</h1> {/* Display the business name. */}
            <p>{profile?.address}{profile?.city ? ` · ${profile.city}` : ''}</p> {/* Display its location. */}
            <div className="partner-profile-stats"> {/* Show the count of people following this partner. */}
              <strong>{profile?.followersCount || 0}</strong><span>followers</span> {/* Display the persistent follower total. */}
              <strong>{videos.length}</strong><span>reels</span> {/* Display the number of published reels. */}
            </div> {/* Finish profile stats. */}
            <button className="reel-btn partner-follow-profile" onClick={handleFollow}>{following ? 'Following' : 'Follow'}</button> {/* Let users follow from the profile. */}
          </div> {/* Finish partner identity. */}
        </div> {/* Finish profile heading. */}
        <h2 className="partner-reels-title">Reels</h2> {/* Label the partner's published video grid. */}
        {videos.length === 0 ? <p className="profile-muted">This partner has not posted any reels yet.</p> : <div className="partner-reel-grid">{/* Render partner reels in a responsive grid. */}
          {videos.map((item) => <article className="partner-reel-tile" key={item._id}> {/* Keep each reel independently playable. */}
            <video src={item.video} controls playsInline preload="metadata" /> {/* Let visitors play a reel directly from the profile. */}
            <strong>{item.name}</strong> {/* Display the food name below its video. */}
            <p>{item.description}</p> {/* Display the food description. */}
          </article>)} {/* Finish rendering each reel tile. */}
        </div>} {/* Finish the reel grid or empty state. */}
      </>} {/* Finish the profile's loading and error states. */}
    </section> {/* Finish the public profile card. */}
    <BottomNav profileTo={`/food-partner/${id}`} />{/* Keep Home, Saved, and this partner profile evenly spaced. */}
  </main>; // Return the partner profile page.
}; // Finish the partner profile component.

export default Profile; // Export the profile for the router.
