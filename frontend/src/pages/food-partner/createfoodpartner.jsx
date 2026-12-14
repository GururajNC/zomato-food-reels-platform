import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'
import '../../styles/theme.css'
import '../../styles/createfoodpartner.css'
import axios from 'axios';
import { Link } from 'react-router-dom';
import PartnerOrders from './PartnerOrders.jsx'; // Show new customer orders in the partner studio.
import PartnerDashboard from './PartnerDashboard.jsx'; // Show reel engagement and order metrics in the studio.


const CreateFoodPartner = () => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('') // Keep the listing price partners want customers to pay.
  const [videoFile, setVideoFile] = useState(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [partnerReady, setPartnerReady] = useState(false) // Remember whether the current cookie belongs to a food partner.
  const [checkingPartner, setCheckingPartner] = useState(true) // Avoid flashing the upload form before role validation finishes.

  useEffect(() => { // Verify the current account before exposing reel publishing.
    axios.get(`${API_URL}/api/auth/foodpartner/me`, { withCredentials: true }) // Ask the backend to validate the partner cookie.
      .then(() => setPartnerReady(true)) // Allow the upload workspace only for a partner session.
      .catch(() => setPartnerReady(false)) // Keep user accounts and visitors out of partner publishing.
      .finally(() => setCheckingPartner(false)) // Finish the role check whether it succeeds or fails.
  }, []) // Verify the session once when opening the studio.

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setVideoFile(file)
      setVideoUrl(URL.createObjectURL(file))
    } else {
      setVideoFile(null)
      setVideoUrl('')
    }
  }

  const handleSubmit = async(e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    if (!name.trim() || !description.trim() || !videoFile) {
      setError('Add a food name, description, and video before posting.')
      return
    }
    const form = new FormData()
    form.append('name', name)
    form.append('description', description)
    form.append('price', price) // Send price together with the food name and description.
    if (videoFile) form.append('video', videoFile)

    setSubmitting(true)
    try {
      await axios.post(`${API_URL}/api/food/`, form, { withCredentials: true })
      setName('')
      setDescription('')
      setPrice('') // Clear the price field after a reel was posted.
      setVideoFile(null)
      setVideoUrl('')
      const input = document.getElementById('videoInput')
      if (input) input.value = ''
      setMessage('Your reel is live. Add another one whenever you’re ready.')
    } catch (uploadError) {
      setError(uploadError.response?.data?.message || 'Could not post this reel. Please sign in as a food partner and try again.')
    } finally {
      setSubmitting(false)
    }

  }

  return (
    <div className="create-food-page">
      <nav className="partner-workspace-nav">
        <Link to="/">← View reels</Link>
        <strong>Partner studio</strong>
        <Link to="/food-partner/login">Partner sign in</Link>
      </nav>
      {checkingPartner ? <div className="create-food-card"><p>Checking partner account…</p></div> : !partnerReady ? <div className="create-food-card partner-signin-prompt">{/* Explain why a user session cannot publish partner reels. */}
        <h1>Partner sign in required</h1>{/* State the account type needed to publish. */}
        <p>User accounts can watch, like, and save reels. Sign in or register as a food partner to post.</p>{/* Explain the separate user and partner permissions. */}
        <Link className="btn" to="/food-partner/login">Continue to partner sign in</Link>{/* Provide a direct route to partner authentication. */}
      </div> : <div className="create-food-card">{/* Render the upload form only after partner authentication succeeds. */}
        <PartnerDashboard />{/* Give partners a quick view of business activity. */}
        <PartnerOrders />{/* Keep the partner's incoming orders visible in the same workspace as reel posting. */}
        <div className="create-header">
          <div className="title-row">
            <h1>🍽️ Create Delicious Dish</h1>
          </div>
          <p className="sub">Add a mouth-watering item. Upload a short video to showcase it.</p>
          {message && <p className="upload-message" role="status">{message}</p>}
          {error && <p className="upload-error" role="alert">{error}</p>}
        </div>

        <form className="create-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>Name <span className="label-emoji">🍔</span></label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Food name (e.g., Spicy Paneer Wrap)"
            />
          </div>

          <div className="field">
            <label>Price</label>{/* Ask the partner for the price used to calculate order totals. */}
            <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price per portion" required />{/* Store a non-negative per-portion price. */}
          </div>

          <div className="field">
            <label>Description <span className="label-emoji">📝</span></label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short, tasty description"
            />
          </div>

          <div className="field">
            <label>Video <span className="label-emoji">🎬</span></label>
            <input
              id="videoInput"
              type="file"
              accept="video/*"
              onChange={handleVideoChange}
              style={{ display: 'none' }}
            />

            <label htmlFor="videoInput" className="file-drop">
              <div className="file-drop-inner">
                <div className="file-icon">📤</div>
                <div className="file-text">
                  {videoFile ? (
                    <>
                      <strong>{videoFile.name}</strong>
                      <span className="muted"> • {Math.ceil(videoFile.size / 1024)} KB</span>
                    </>
                  ) : (
                    <>
                      Click to upload or drag a short video (max 60s)
                    </>
                  )}
                </div>
              </div>
            </label>

            {videoUrl && (
              <div className="video-preview">
                <div className="video-wrap">
                  <video controls src={videoUrl} />
                  <div className="play-overlay">▶</div>
                </div>
              </div>
            )}
          </div>

          <div className="actions">
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setName('')
                setDescription('')
                setVideoFile(null)
                setVideoUrl('')
                // reset underlying file input
                const inp = document.getElementById('videoInput')
                if (inp) inp.value = ''
              }}
            >
              Reset
            </button>
            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post reel'}
            </button>
          </div>
        </form>
      </div>}{/* Finish either the partner upload form or sign-in prompt. */}
    </div>
  )
}

export default CreateFoodPartner
