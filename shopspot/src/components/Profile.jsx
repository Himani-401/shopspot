import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { apiUrl } from '../config/api';

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true); // Start loading
      setError(null); // Clear previous errors
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login'); // Redirect to login if no token found
          return;
        }

        const response = await axios.get(apiUrl('/api/auth/profile'), {
          headers: {
            Authorization: `Bearer ${token}`, // Send token in headers for authentication
          },
        });

        setProfile(response.data.user);
      } catch (error) {
        console.error('Error fetching profile:', error);
        // Handle specific error cases
        if (error.response && error.response.status === 401) {
          setError('Session expired. Please log in again.');
          localStorage.clear(); // Clear token and other data
          window.dispatchEvent(new Event('shopspot-auth-change'));
          navigate('/login'); // Redirect to login
        } else {
          setError('Error fetching profile. Please try again later.');
        }
      } finally {
        setLoading(false); // Stop loading
      }
    };

    fetchProfile();
  }, [navigate]);

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  const userRole = localStorage.getItem('role'); // Check user role from localStorage

  return (
    <div className="profile-container">
      <h2>{userRole === 'seller' ? 'Seller Profile' : 'Shopper Profile'}</h2>
      <div className="profile-info">
        <p><strong>Username:</strong> {profile.username}</p>
        <p><strong>Email:</strong> {profile.email}</p>
        {/* Add more fields from profile data */}
      </div>

      {/* Role-specific content */}
      {userRole === 'seller' && (
        <div className="seller-info">
          <h3>Seller Dashboard</h3>
          <p>Manage your products, orders, and earnings.</p>
          {/* Add seller-specific actions or links */}
        </div>
      )}

      {userRole === 'shopper' && (
        <div className="shopper-info">
          <h3>Shopper Dashboard</h3>
          <p>Browse and buy products from your favorite sellers.</p>
          {/* Add shopper-specific actions or links */}
        </div>
      )}
    </div>
  );
};

export default Profile;
