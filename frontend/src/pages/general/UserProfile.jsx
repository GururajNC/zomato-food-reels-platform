import { API_URL } from '../../config.js'; // Backend base URL, configurable per environment.
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import '../../styles/reels.css'
import BottomNav from '../../components/BottomNav.jsx' // Reuse the shared Home, Saved, and Profile bar.

const API = `${API_URL}/api/auth`

export default function UserProfile() {
  const [user, setUser] = useState(null)
  const [likedFoods, setLikedFoods] = useState([])
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [loadingLikes, setLoadingLikes] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [signedIn, setSignedIn] = useState(null) // Track profile authentication separately from editable-form errors.
  const [profileLoading, setProfileLoading] = useState(true) // Distinguish a slow profile response from a failed request.
  const [likedError, setLikedError] = useState('') // Explain when liked reels could not be loaded.
  const navigate = useNavigate()

  useEffect(() => {
    axios.get(`${API}/user/me`, { withCredentials: true })
      .then(({ data }) => {
        setSignedIn(true) // Mark the page authenticated after the profile endpoint succeeds.
        setUser(data.user)
        setName(data.user.name || '')
        setBio(data.user.bio || '')
        setPhotoPreview(data.user.profilePhoto || '')
      })
      .catch((requestError) => { // Distinguish a missing login from a server or database error.
        if ([401, 403].includes(requestError.response?.status)) { setSignedIn(false); setError('Please sign in with a user account to view your profile.') } // Show sign-in for missing, expired, or wrong-role sessions.
        else { setSignedIn(true); setError(requestError.response?.data?.message || 'Could not load your profile. Check that the backend is running.') } // Explain infrastructure and API failures honestly.
      })
      .finally(() => setProfileLoading(false)) // Always finish the loading state after the request.

    axios.get(`${API}/user/likes`, { withCredentials: true })
      .then(({ data }) => setLikedFoods(Array.isArray(data.likedFoods) ? data.likedFoods : []))
      .catch(() => setLikedError('Could not load liked reels. Refresh the page to try again.')) // Keep liked reel errors visible.
      .finally(() => setLoadingLikes(false))
  }, [])

  function selectPhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for your profile photo.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile photos must be 5 MB or smaller.')
      return
    }
    setError('')
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    const form = new FormData()
    form.append('name', name)
    form.append('bio', bio)
    if (photo) form.append('photo', photo)
    try {
      const { data } = await axios.patch(`${API}/user/profile`, form, { withCredentials: true })
      setUser(data.user)
      setPhoto(null)
      setPhotoPreview(data.user.profilePhoto || '')
      setMessage('Profile updated.')
    } catch (saveError) {
      setError(saveError.response?.data?.message || 'Could not save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function logout() {
    try {
      await axios.get(`${API}/user/logout`, { withCredentials: true })
      navigate('/user/login')
    } catch {
      setError('Could not log out. Please try again.')
    }
  }

  if (profileLoading) { // Show progress instead of a blank profile while the backend responds.
    return <main className="account-page"><section className="account-card"><p>Loading your profile…</p></section><BottomNav /></main> // Keep navigation usable during profile loading.
  }

  if (signedIn === false) { // Show the sign-in prompt only when profile authentication failed.
    return <main className="account-page"><section className="account-card">
      <Link className="account-back" to="/">← Back to reels</Link>
      <h1>Your profile</h1>
      <p role="alert">{error} <Link to="/user/login">Sign in</Link></p>
    </section><BottomNav />{/* Keep the three primary destinations available on this state too. */}</main>
  }

  if (!user) { // Show a retry option when the backend could not return profile data.
    return <main className="account-page"><section className="account-card"><Link className="account-back" to="/">← Back to reels</Link><h1>Your profile</h1><p role="alert">{error || 'Could not load your profile.'}</p><button className="reel-btn" onClick={() => window.location.reload()}>Try again</button></section><BottomNav /></main> // Avoid showing an infinite loading state after an API error.
  }

  return (
    <main className="account-page account-page-wide">
      <section className="account-card account-card-wide">
        <header className="account-profile-header">
          <Link className="account-back" to="/">← Back to reels</Link>
          <button className="account-logout" onClick={logout}>Log out</button>
        </header>
        {!user ? <p>Loading your profile…</p> : <>
          <div className="profile-summary">
            {photoPreview ? <img className="profile-avatar" src={photoPreview} alt="Your profile" /> : <div className="profile-avatar profile-avatar-empty">{name.slice(0, 1).toUpperCase() || '👤'}</div>}
            <div><h1>{user.name}</h1><p>{user.email}</p><p className="profile-bio-preview">{user.bio || 'Add a short bio about yourself.'}</p></div>
          </div>
          <form className="profile-edit-form" onSubmit={saveProfile}>
            <h2>Edit profile</h2>
            <label htmlFor="profile-name">Name</label>
            <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
            <label htmlFor="profile-bio">Bio</label>
            <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={300} placeholder="Tell people a little about yourself" />
            <label htmlFor="profile-photo">Profile photo</label>
            <input id="profile-photo" type="file" accept="image/*" onChange={selectPhoto} />
            <small>{bio.length}/300 characters · image up to 5 MB</small>
            {message && <p className="profile-notice" role="status">{message}</p>}
            {error && <p className="profile-error" role="alert">{error}</p>}
            <button className="reel-btn profile-save" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          </form>
        </>}

        <section className="liked-reels-section">
          <h2>Liked reels <span>{likedFoods.length}</span></h2>
          {loadingLikes ? <p>Loading liked reels…</p> : likedError ? <p className="profile-muted" role="alert">{likedError}</p> : likedFoods.length === 0 ? <p className="profile-muted">You haven’t liked any reels yet.</p> :
            <div className="liked-reels-grid">{likedFoods.map((food) => <article className="liked-reel-card" key={food._id}>
              <video src={food.video} controls playsInline preload="metadata" />
              <h3>{food.name}</h3>
              <p>{food.description}</p>
              <small>♥ {food.likeCount || 0} likes</small>
            </article>)}</div>
          }
        </section>
        <div className="account-actions"><Link className="reel-btn" to="/saved">Saved reels</Link><Link className="reel-btn" to="/user/orders">My orders</Link></div>
      </section>
      <BottomNav />{/* Keep Home, Saved, and Profile equally spaced below profile content. */}
    </main>
  )
}
