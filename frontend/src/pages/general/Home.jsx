import React, { useEffect, useRef, useState } from 'react'
import '../../styles/reels.css'
import axios from "axios"
import { Link, useNavigate } from 'react-router-dom'
import BottomNav from '../../components/BottomNav.jsx' // Reuse the evenly spaced Home, Saved, and Profile bar.

// useEffect(() => {

//   axios.get(`http://localhost:3000/api/user/${id}`,{withCredentials:true})

// }, [id]);


const Home = () => {
  const containerRef = useRef(null)
  const [videos,setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState('')
  const [account, setAccount] = useState(null) // Keep the signed-in account type so actions match the account.
  const [followStates, setFollowStates] = useState({}) // Cache follow state and follower totals for reel partners.
  const [actionError, setActionError] = useState('') // Show useful feedback when a reel action fails.
  const [orderItem, setOrderItem] = useState(null) // Hold the food reel selected for checkout.
  const [orderError, setOrderError] = useState('') // Show checkout and API validation messages.
  const [orderComplete, setOrderComplete] = useState(false) // Switch the dialog to confirmation after an order is accepted.
  const [ordering, setOrdering] = useState(false) // Prevent duplicate order submissions.
  const [searchText, setSearchText] = useState('') // Filter reels by dish, description, or food partner.
  const [cityFilter, setCityFilter] = useState('') // Narrow the reel feed to one partner city.
  const [commentItem, setCommentItem] = useState(null) // Keep the selected reel open while comments and reviews are viewed.
  const [comments, setComments] = useState([]) // Store the selected reel's saved comments.
  const [reviews, setReviews] = useState([]) // Store completed-order reviews for the selected food.
  const [commentDraft, setCommentDraft] = useState('') // Keep the current user's comment text before it is submitted.
  const [commentError, setCommentError] = useState('') // Display comment-load and comment-submit errors.
  const [commentSending, setCommentSending] = useState(false) // Prevent duplicate comment submissions.
  const navigate = useNavigate() // Send unauthenticated users to the correct sign-in page.
  const cityOptions = [...new Set(videos.map((item) => item.partnerCity).filter(Boolean))].sort(); // Create city choices from available reel partners.
  const visibleVideos = videos.filter((item) => { // Apply the user's text search and city selection to the feed.
    const searchValue = searchText.trim().toLowerCase(); // Normalize search text once for this reel.
    const matchesText = !searchValue || `${item.name} ${item.description} ${item.partnerName}`.toLowerCase().includes(searchValue); // Match dish, description, and partner names.
    const matchesCity = !cityFilter || item.partnerCity === cityFilter; // Keep only reels from the selected city.
    return matchesText && matchesCity; // Show only reels that pass both active filters.
  }); // Finish calculating visible reels.

  async function openComments(item) { // Load saved comments and reviews for the selected reel.
    setCommentItem(item); // Open the shared comments-and-reviews dialog.
    setComments([]); // Clear the previous reel's comments while the new request runs.
    setReviews([]); // Clear the previous reel's reviews while the new request runs.
    setCommentError(''); // Clear errors from a previously opened dialog.
    try { // Fetch public comments and customer reviews together.
      const [commentResponse, reviewResponse] = await Promise.all([axios.get(`http://localhost:3000/api/food/${item._id}/comments`), axios.get(`http://localhost:3000/api/food/${item._id}/reviews`)]); // Load both discussion lists for this food.
      setComments(commentResponse.data.comments || []); // Display persisted reel comments.
      setReviews(reviewResponse.data.reviews || []); // Display reviews from completed orders.
    } catch { // Show the same useful error if either discussion request fails.
      setCommentError('Could not load comments and reviews. Check the backend connection and retry.'); // Explain the failed request.
    } // Finish loading the discussion data.
  } // Finish opening the comments dialog.

  async function submitComment(event) { // Save the signed-in user's comment to MongoDB.
    event.preventDefault(); // Keep the dialog open instead of reloading the page.
    if (account?.type !== 'user') return navigate('/user/login'); // Require a user account to write a comment.
    setCommentSending(true); // Disable the comment submit button while the API is writing.
    setCommentError(''); // Clear an earlier error before retrying.
    try { // Save the comment and append the server response immediately.
      const { data } = await axios.post(`http://localhost:3000/api/food/${commentItem._id}/comments`, { body: commentDraft }, { withCredentials: true }); // Post the comment with the user's session.
      setComments((current) => [data.comment, ...current]); // Show the saved comment at the top of the list.
      setCommentDraft(''); // Clear the input after a successful post.
      setVideos((current) => current.map((food) => food._id === commentItem._id ? { ...food, commentsCount: (food.commentsCount || 0) + 1 } : food)); // Update the count shown under the reel.
    } catch (requestError) { // Display validation and connectivity errors without closing the dialog.
      setCommentError(requestError.response?.data?.message || 'Could not post your comment. Please try again.'); // Explain how the user can recover.
    } finally { // Always restore the comment submit button.
      setCommentSending(false); // Re-enable the form after the request finishes.
    } // Finish comment submission cleanup.
  } // Finish posting a reel comment.

  useEffect(() => { // Identify whether this browser has a user or partner session.
    axios.get('http://localhost:3000/api/auth/user/me', { withCredentials: true }) // Try the user session first.
      .then(({ data }) => setAccount({ type: 'user', ...data.user })) // Store the signed-in user's public details.
      .catch(() => axios.get('http://localhost:3000/api/auth/foodpartner/me', { withCredentials: true }) // If not a user, check for a partner session.
        .then(({ data }) => setAccount({ type: 'partner', ...data.foodPartner })) // Store the partner's public details.
        .catch(() => setAccount(null))) // Treat missing sessions as a signed-out visitor.
  }, []) // Run the account check once when the feed opens.

  useEffect(() => { // Load follow status after reels and a user session are available.
    if (videos.length === 0) return // Wait until reels identify the partners whose counts are needed.
    const partnerIds = [...new Set(videos.map((item) => item.foodPartner).filter(Boolean).map(String))] // Query each partner once.
    Promise.all(partnerIds.map(async (id) => { // Load the public count for each partner in parallel.
      try { // Keep a missing partner profile from breaking the other reel follow counts.
      const countResponse = await axios.get(`http://localhost:3000/api/food-partner/followers/${id}`) // Fetch the public follower count.
      if (account?.type !== 'user') return [id, { following: false, ...countResponse.data }] // Visitors can see counts but need a user account to follow.
      const statusResponse = await axios.get(`http://localhost:3000/api/food-partner/follow-status/${id}`, { withCredentials: true }) // Fetch the signed-in user's follow state.
      return [id, statusResponse.data] // Return both follow state and current count.
      } catch { return [id, null] } // Keep the reel usable if one partner lookup fails.
    })) // Finish all partner lookups.
      .then((entries) => setFollowStates(Object.fromEntries(entries.filter(([, data]) => data)))) // Cache successful status responses.
  }, [account, videos]) // Refresh when either the account or the feed changes.

  async function togglePartnerFollow(partnerId) { // Follow or unfollow a partner from a reel.
    if (account?.type !== 'user') return navigate('/user/login') // Ask visitors and partners to sign in as users first.
    try { // Catch server errors so a failed click does not break the feed.
      const { data } = await axios.post(`http://localhost:3000/api/food-partner/follow/${partnerId}`, {}, { withCredentials: true }) // Toggle the stored follow record.
      setFollowStates((previous) => ({ ...previous, [partnerId]: data })) // Update the button and count immediately.
      setActionError('') // Clear an earlier action error after success.
    } catch { // Handle a failed follow request.
      setActionError('Could not update follow. Please sign in as a user and try again.') // Explain the next step.
    } // Finish follow request handling.
  } // Finish the reel follow action.

  async function logout() { // End the session for the account currently shown in the header.
    const route = account?.type === 'partner' ? 'foodpartner' : 'user' // Select the matching logout endpoint.
    await axios.get(`http://localhost:3000/api/auth/${route}/logout`, { withCredentials: true }) // Clear the shared sign-in cookie.
    setAccount(null) // Update the header immediately after logout.
  } // Finish logout handling.

  async function submitOrder(event) { // Send the user's delivery request to the food partner.
    event.preventDefault() // Keep the browser from reloading the reel feed.
    if (account?.type !== 'user') return navigate('/user/login') // Require a signed-in user account to order.
    const form = new FormData(event.currentTarget) // Read quantity and delivery details from the checkout form.
    setOrdering(true) // Disable the submit control while the API saves the order.
    setOrderError('') // Clear an earlier checkout error.
    try { // Handle success and API failures without losing the feed.
      await axios.post('http://localhost:3000/api/food/orders', { foodId: orderItem._id, quantity: form.get('quantity'), deliveryAddress: form.get('deliveryAddress'), phone: form.get('phone'), note: form.get('note') }, { withCredentials: true }) // Create an order linked to this reel and partner.
      setOrderComplete(true) // Show confirmation only after the backend persisted the order.
    } catch (requestError) { // Read any validation message returned by the backend.
      setOrderError(requestError.response?.data?.message || 'Could not place your order. Please try again.') // Keep the customer informed.
    } finally { // Always release the order submit button.
      setOrdering(false) // Re-enable the form after the request finishes.
    } // Finish order request cleanup.
  } // Finish submitting a food order.

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const videos = Array.from(container.querySelectorAll('.reel-item video'))

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target
          if (entry.intersectionRatio >= 0.6) {
            const playPromise = video.play()
            if (playPromise && typeof playPromise.then === 'function') playPromise.catch(() => {})
            const foodId = video.closest('.reel-item')?.dataset.foodId; // Find the food record attached to the visible video.
            const viewKey = `viewed-reel-${foodId}`; // Keep a session key so scrolling back does not count another view.
            if (foodId && !sessionStorage.getItem(viewKey)) { // Count the first meaningful view for this browser session.
              sessionStorage.setItem(viewKey, '1'); // Mark it before the request to prevent duplicate increments.
              axios.post(`http://localhost:3000/api/food/${foodId}/view`).then(({ data }) => setVideos((current) => current.map((food) => food._id === foodId ? { ...food, viewsCount: data.viewsCount } : food))).catch(() => {}); // Update partner analytics without interrupting playback.
            } // Finish one-time view tracking.
          } else {
            try {
              video.pause()
            } catch {
              return
            }
          }
        })
      },
      { threshold: [0.25, 0.5, 0.75] }
    )

    videos.forEach((v) => {
      v.muted = true
      v.playsInline = true
      observer.observe(v)
    })

    return () => {
      observer.disconnect()
    }
  }, [visibleVideos])

  useEffect(()=>{
    axios.get("http://localhost:3000/api/food",{withCredentials :true})
    .then(response=>{
      setVideos(Array.isArray(response.data.foodItems) ? response.data.foodItems : [])
    })
    .catch((error) => {
      console.error(error);
      setFeedError('Videos could not be loaded. Check that the backend and MongoDB are running, then refresh.');
    })
    .finally(() => setLoading(false));
  },[])

  // useEffect(() => {
  //   // ensure likes entries exist
  //   const map = {}
  //   videos.forEach((v) => { map[v._id] = likes[v._id] || 0 })
  //   setLikes(map)
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [videos])

  async function toggleSave(item){
   const response = await axios.post(
    "http://localhost:3000/api/food/save",
    { foodId: item._id }, 
    { withCredentials: true }
  )
    console.log(response.data);
    if (response.data.saved){
      // console.log("saved video")
   setVideos((prev)=>
        prev.map(v=>
          v._id===item._id ? {...v, saveCount : v.saveCount + 1} : v
        )
      )
  }else{
    // console.log("removed from save (1)")
     setVideos(prev=>
      prev.map(
        v=>v._id===item._id ? {...v , saveCount: v.saveCount - 1 } : v 
      )
    )
  }

  }
  
async function handleLike(item) {
 

    // console.log(item._id);
    const response = await axios.post(
      "http://localhost:3000/api/food/like",
      { foodId: item._id },
      { withCredentials: true }
    );

    // console.log(response.data.like)

    if(response.data.liked){
      console.log("liked video");
      setVideos((prev)=>
        prev.map(v=>
          v._id===item._id ? {...v, likeCount : v.likeCount + 1} : v
        )
      )
    }else {
      console.log("unliked video ");
      setVideos((prev)=>
        prev.map(v=>
          v._id===item._id ? {...v, likeCount : v.likeCount -1 } : v
        )
      )
    }
  }


  return (
    <div className="reels-container" ref={containerRef}>
      {loading && <div className="feed-state">Loading videos…</div>}
      <header className="reel-topbar"> {/* Show account actions without placing reel creation on user accounts. */}
        <Link className="reel-brand" to="/">Food Reels</Link>
        <div className="reel-top-actions">
          {!account && <Link to="/user/login">User sign in</Link>}{/* Let signed-out visitors start a user session. */}
          {!account && <Link to="/food-partner/login">Partner sign in</Link>}{/* Let partners access their studio. */}
          {account?.type === 'user' && <><Link to="/user/orders">My orders</Link><Link to="/user/profile">Profile</Link><button onClick={logout}>Log out</button></>}{/* Give users access to their orders, profile, and logout. */}
          {account?.type === 'partner' && <><Link className="partner-cta" to="/createfoodpartner">Post a reel</Link><Link to={`/food-partner/${account.id}`}>Partner profile</Link><button onClick={logout}>Log out</button></>}{/* Show publishing and partner profile actions only to partners. */}
        </div>
      </header>
      {actionError && <div className="reel-action-error" role="alert">{actionError}</div>}{/* Keep follow errors visible above the reels. */}
      {!loading && feedError && (
        <div className="feed-state">
          <h2>Couldn’t load videos</h2>
          <p>{feedError}</p>
          <button className="reel-btn" onClick={() => window.location.reload()}>Try again</button>
        </div>
      )}
      {!loading && !feedError && videos.length === 0 && (
        <div className="feed-state">
          <h2>No videos yet</h2>
          <p>A food partner can sign in and upload the first food video.</p>
          <Link className="reel-btn" to="/food-partner/login">Partner sign in</Link>
        </div>
      )}
      <div className="feed-tools">{/* Put search and city filters just below the account header. */}
        <input aria-label="Search food reels" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search food or partner" />{/* Filter by food, description, or partner name. */}
        <select aria-label="Filter by city" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)}><option value="">All cities</option>{cityOptions.map((city) => <option key={city} value={city}>{city}</option>)}</select>{/* Let users narrow the feed by partner city. */}
      </div>
      {!loading && !feedError && visibleVideos.length === 0 && videos.length > 0 && <div className="feed-state"><h2>No matching reels</h2><p>Change the search or city filter to see more food.</p></div>}{/* Explain an empty filtered result. */}
      {visibleVideos.map((item) => (
        <section className="reel-item" data-food-id={item._id} key={item._id}>
          <div className="reel-overlay">
            <p className="reel-desc">{item.name} · {item.description}{Number.isFinite(item.price) ? ` · ₹${item.price}` : ''}</p>
            <div className="reel-partner-actions">{/* Keep store and follow controls together beside each reel. */}
              <button className="reel-btn reel-follow-button" onClick={() => { setOrderItem(item); setOrderError(''); setOrderComplete(false) }}>Order</button>{/* Open checkout for this food item. */}
              <Link className="reel-btn" to={`/food-partner/${item.foodPartner}`}>Visit store</Link>{/* Open this partner's profile. */}
              <button className="reel-btn reel-follow-button" onClick={() => togglePartnerFollow(String(item.foodPartner))}>{followStates[item.foodPartner]?.following ? 'Following' : 'Follow'}{followStates[item.foodPartner] ? ` · ${followStates[item.foodPartner].followersCount}` : ''}</button>{/* Toggle the partner follow state and show its count. */}
            </div>
          </div>

          <div className="reel-icons">
            <div className="reel-icon-wrap">
              <button className="icon-btn" onClick={() => handleLike(item)} aria-label="like">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 .0-7.8z"></path></svg>
              </button>
              <div className="icon-meta">likes: {item.likeCount}</div>
            </div>

            <div className="reel-icon-wrap">
              <button className={`icon-btn `} onClick={() => toggleSave(item)} aria-label="save">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
              </button>
              <div className="icon-meta">save: {item.saveCount}</div>
            </div>

            <div className="reel-icon-wrap">
              <button className="icon-btn" onClick={() => openComments(item)} aria-label="comments and reviews">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
              </button>
              <div className="icon-meta">comments: {item.commentsCount || 0}</div>
            </div>
            <div className="icon-meta reel-rating">★ {Number(item.ratingAverage || 0).toFixed(1)} ({item.ratingCount || 0})</div>{/* Show the average rating from completed orders. */}
          </div>

          <video
            src={item.video}
            loop
            autoPlay
            playsInline
            muted
            preload="metadata"
            className="reel-video"
          />
        </section>
      ))}

      {orderItem && <div className="order-modal-backdrop" onClick={() => setOrderItem(null)}>{/* Dim the feed while the customer enters delivery details. */}
        <section className="order-modal" role="dialog" aria-modal="true" aria-labelledby="order-dialog-title" onClick={(event) => event.stopPropagation()}>{/* Keep clicks inside the checkout dialog. */}
          <button className="order-modal-close" onClick={() => setOrderItem(null)} aria-label="Close checkout">×</button>{/* Let the customer return to the reel. */}
          {!orderComplete ? <><h2 id="order-dialog-title">Order {orderItem.name}</h2><p className="order-price">{Number.isFinite(orderItem.price) ? `₹${orderItem.price} per portion` : 'The partner will confirm the price'}</p><form className="order-form" onSubmit={submitOrder}>{/* Collect the details needed to deliver this food. */}
            <label>Quantity<input type="number" name="quantity" min="1" max="99" defaultValue="1" required /></label>{/* Let the user choose a valid number of portions. */}
            <label>Delivery address<textarea name="deliveryAddress" maxLength="500" required placeholder="House, street, area, city" /></label>{/* Ask where the partner should deliver the order. */}
            <label>Phone number<input name="phone" type="tel" maxLength="30" required placeholder="Contact number" /></label>{/* Give the partner a delivery contact number. */}
            <label>Note (optional)<textarea name="note" maxLength="500" placeholder="Delivery instructions or food preferences" /></label>{/* Collect optional customer instructions. */}
            {orderError && <p className="order-error" role="alert">{orderError}</p>}{/* Show any validation or network error. */}
            <button className="reel-btn order-submit" type="submit" disabled={ordering}>{ordering ? 'Sending order…' : 'Place order'}</button>{/* Submit the order to the food partner. */}
          </form></> : <div className="order-confirmation"><h2 id="order-dialog-title">Order sent</h2><p>Your order is now in the partner’s incoming orders. You can follow its status from My orders.</p><Link className="reel-btn" to="/user/orders" onClick={() => setOrderItem(null)}>View my orders</Link></div>}{/* Confirm the saved order and link to its status. */}
        </section>
      </div>}{/* Finish checkout dialog. */}

      {commentItem && <div className="order-modal-backdrop" onClick={() => setCommentItem(null)}>{/* Reuse the centered dialog treatment for reel discussions. */}
        <section className="order-modal discussion-modal" role="dialog" aria-modal="true" aria-labelledby="discussion-title" onClick={(event) => event.stopPropagation()}>{/* Keep clicks inside the comments panel. */}
          <button className="order-modal-close" onClick={() => setCommentItem(null)} aria-label="Close discussion">×</button>{/* Return to the reel feed. */}
          <h2 id="discussion-title">{commentItem.name}: reviews & comments</h2>{/* Identify the food being discussed. */}
          {commentError && <p className="order-error" role="alert">{commentError}</p>}{/* Keep failed loads or posts visible. */}
          <h3>Customer reviews</h3>{reviews.length ? reviews.map((review) => <article className="discussion-entry" key={review._id}><strong>{review.user?.fullName || 'Customer'} · {'★'.repeat(review.rating)}</strong><p>{review.reviewText || 'No written review.'}</p></article>) : <p className="profile-muted">No completed-order reviews yet.</p>}{/* Render saved order reviews, if any. */}
          <h3>Comments</h3>{comments.length ? comments.map((comment) => <article className="discussion-entry" key={comment._id}><strong>{comment.user?.fullName || 'User'}</strong><p>{comment.body}</p></article>) : <p className="profile-muted">Be the first to comment.</p>}{/* Render comments stored for this reel. */}
          <form className="order-form" onSubmit={submitComment}><label>Add a comment<textarea value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} maxLength={1000} required placeholder="Share what you think" /></label><button className="reel-btn order-submit" disabled={commentSending}>{commentSending ? 'Posting…' : 'Post comment'}</button></form>{/* Save a new comment through the backend. */}
        </section>
      </div>}{/* Finish discussion dialog. */}

      <BottomNav profileTo={account?.type === 'partner' ? `/food-partner/${account.id}` : '/user/profile'} />{/* Keep Home, Saved, and the correct account profile equally spaced. */}
    </div>
  )
}

export default Home
