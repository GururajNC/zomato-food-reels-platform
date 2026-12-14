import { API_URL } from '../config.js'; // Backend base URL, configurable per environment.
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/auth.css';
import axios from 'axios'
import { useNavigate } from 'react-router-dom';

const PartnerLogin = ()=>{
  const navigate=useNavigate()
  const [error, setError] = useState('') // Show login errors on the page instead of leaving the form unresponsive.
  const [submitting, setSubmitting] = useState(false) // Prevent duplicate partner sign-in requests.
  
return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Partner sign in</h2>
          <p>Access your partner dashboard and manage orders.</p>
          <div style={{marginTop:10}} className="small">Looking for a user account? <Link to="/user/login">Switch to user sign in</Link></div>
        </div>

        <form className="auth-form" onSubmit={async(e)=>{e.preventDefault(); setError(''); setSubmitting(true); // Start a visible, guarded partner sign-in attempt.
        const email=e.target.email.value;
        const password =e.target.password.value;
        try { await axios.post(`${API_URL}/api/auth/foodpartner/login`,{
          email,
          password
        },{
          withCredentials:true
        })

        navigate("/createfoodpartner")
        } catch (requestError) { setError(requestError.response?.data?.message || 'Could not sign in. Check your details and try again.') } finally { setSubmitting(false) } // Show an API error and always restore the submit button.
        }
        }>
          <div className="field">
            <label>Email</label>
            <input id='email' name='email' type="email" placeholder="owner@restaurant.com" />
          </div>

          <div className="field">
            <label>Password</label>
            <input id='password' name='password' type="password" placeholder="Your password" />
          </div>

          {error && <p className="small" role="alert">{error}</p>}{/* Explain why partner authentication failed. */}
          <div className="actions">
            <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
            <Link className="btn secondary" to="/food-partner/register">Register</Link>
          </div>

          <div className="small">Need help? Contact support for partner access.</div>
        </form>
      </div>
    </div>
  )
}

export default PartnerLogin;
