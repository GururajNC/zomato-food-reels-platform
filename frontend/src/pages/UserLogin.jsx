import { API_URL } from '../config.js'; // Backend base URL, configurable per environment.
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/auth.css';
import axios from 'axios'

const UserLogin = ()=>{
  const navigate = useNavigate();
  const [error, setError] = useState(''); // Show useful user sign-in errors beside the form.
  const [submitting, setSubmitting] = useState(false); // Prevent repeated user sign-in requests.
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Welcome back</h2>
          <p>Sign in to continue to your account.</p>
          <div style={{marginTop:10}} className="small">Are you a partner? <Link to="/food-partner/login">Switch to partner</Link></div>
        </div>

        <form className="auth-form" 
        onSubmit={
          async(e)=>{
            e.preventDefault();
            setError(''); setSubmitting(true); // Begin the sign-in request and clear an older error.
            
            const email= e.target.email.value;
            const password=e.target.password.value;

            try { await axios.post(`${API_URL}/api/auth/user/login`,
            {
              email,
              password
            },{
              withCredentials:true
            })
            navigate("/")
            } catch (requestError) { setError(requestError.response?.data?.message || 'Could not sign in. Check your details and try again.') } finally { setSubmitting(false) } // Keep errors visible and always restore the button.
            }
        }>
          <div className="field">
            <label>Email</label>
            <input id='email' name='email' type="email" placeholder="you@example.com" />
          </div>

          <div className="field">
            <label>Password</label>
            <input id='password' name='password' type="password" placeholder="Your password" />
          </div>

          {error && <p className="small" role="alert">{error}</p>}{/* Explain why user authentication failed. */}
          <div className="actions">
            <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
            <Link className="btn secondary" to="/user/register">Create account</Link>
          </div>

          <div className="small">Forgot password? Contact support to reset it.</div>
        </form>
      </div>
    </div>
  )
}

export default UserLogin;
