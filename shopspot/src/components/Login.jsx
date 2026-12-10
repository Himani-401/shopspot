import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Login.css'; // Import the CSS file
import { apiUrl } from '../config/api';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('shopper'); // Default role
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check for an existing token in localStorage
    const token = localStorage.getItem('token');
    const storedRole = localStorage.getItem('role');

    // If the user is already logged in, redirect based on their role
    if (token) {
      if (storedRole === 'shopper') {
        navigate('/'); // Navigate to homepage for shopper
      } else if (storedRole === 'seller') {
        navigate('/seller'); // Navigate to seller dashboard
      }
    }
  }, [navigate]); // Ensure this effect runs only once, when the component mounts

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(apiUrl('/api/auth/login'), { email, password, role });

      if (response.data.token) {
        // Save token and role to localStorage
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('role', response.data.role.toLowerCase()); // Save the role in lowercase for case-insensitive comparisons

        // Store the authenticated user ID for cart requests
        localStorage.setItem('userId', response.data.user.id);
        window.dispatchEvent(new Event('shopspot-auth-change'));

        // Redirect user based on role
        if (response.data.role.toLowerCase() === 'shopper') {
          navigate('/'); // Navigate to home page for shopper
        } else if (response.data.role.toLowerCase() === 'seller') {
          navigate('/seller'); // Navigate to seller dashboard
        }
      } else {
        setError('Login failed. No token returned from server');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form onSubmit={handleLogin} className="login-form">
        <h2>Login</h2>
        {error && <p className="error-message">{error}</p>}

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input-field"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="input-field"
          />
        </div>

        <div className="form-group">
          <label htmlFor="role">Role</label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="input-field"
          >
            <option value="shopper">Shopper</option>
            <option value="seller">Seller</option>
          </select>
        </div>

        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Logging in...' : 'Login'}
        </button>
        <p className="signup-prompt">
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
