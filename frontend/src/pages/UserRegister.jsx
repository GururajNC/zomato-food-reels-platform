import { API_URL } from '../config.js'; // Backend base URL, configurable per environment.
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/auth.css';
import axios from 'axios'
import { useNavigate } from 'react-router-dom';

 


const UserRegister = ()=>{
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const fullName = e.target.fullName.value;
      const email = e.target.email.value;
      const password = e.target.password.value;

      await axios.post(`${API_URL}/api/auth/user/register`, {
        fullName,
        email,
        password
      }, {
        withCredentials: true
      });

      navigate('/');
    } catch (requestError) {
      const responseData = requestError.response?.data;
      const diagnostic = responseData?.diagnostic;
      const diagnosticText = diagnostic
        ? ` (${diagnostic.name}${diagnostic.code ? `, code ${diagnostic.code}` : ''})`
        : '';
      setError(responseData?.message
        ? `${responseData.message}${diagnosticText}`
        : 'Could not create your account. Check the backend and database connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Create your account</h2>
          <p>Register as a user to browse delicious restaurants nearby.</p>
          <div style={{marginTop:10}} className="small">Are you a partner? <Link to="/food-partner/register">Switch to partner</Link></div>
        </div>
       

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>Full name</label>
            <input type="text" placeholder="John Doe" id="fullName" name='fullName' required />
          </div>

          <div className="field">
            <label>Email</label>
            <input type="email" placeholder="you@example.com" id='email' name = 'email' required />
          </div>

          <div className="field">
            <label>Password</label>
            <input type="password" placeholder="Create a password" id = 'password' name='password' required />
          </div>

          <div className="divider" />

          {error && <p className="small" role="alert">{error}</p>}

          <div className="actions">
            <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create account'}</button>
            <Link className="btn secondary" to="/user/login">Sign in</Link>
          </div>

          <div className="small">By creating an account you agree to our terms and privacy policy.</div>
        </form>
      </div>
    </div>
  )
}

export default UserRegister;
