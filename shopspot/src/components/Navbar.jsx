import React from 'react';
import './Navbar.css';
import { Link, useNavigate } from 'react-router-dom';

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token'); // Clear the token from localStorage
    localStorage.removeItem('role');  // Optionally, clear the role
    localStorage.removeItem('userId');
    window.dispatchEvent(new Event('shopspot-auth-change'));
    navigate('/login'); // Redirect to the login page
  };

  const isAuthenticated = localStorage.getItem('token');
  const userRole = localStorage.getItem('role'); // Get user role (admin/shopper)

  return (
    <div className='nav'>
      <div className='nav-left'>
        <img
          className='nav-img'
          src='https://i.pinimg.com/736x/0e/3c/00/0e3c004c4c5692d06d359b6b2f10eaed.jpg'
          alt='Logo'
        />
      </div>
      <div className='nav-center'>
        <Link className='nav-items' to='/'>Home</Link> {/* Updated from /home */}
        <Link className='nav-items' to='/shop'>Shop</Link>
        <Link className='nav-items' to='/thrift'>Thrift</Link>
        <Link className='nav-items' to='/about'>About</Link>
        <Link className='nav-items' to='/contact'>Contact</Link>
        <Link className='nav-items' to='/review'>Reviews</Link>
      </div>
      <div className='nav-right'>
        {isAuthenticated ? (
          <>
            {/* Conditionally render based on user role */}
            {userRole === 'seller' && ( // Changed from 'seller' to 'admin'
              <Link className='nav-items' to='/seller'>seller Dashboard</Link>
            )}
            {userRole === 'shopper' && ( // Shopper should be directed to homepage
              <Link className='nav-items' to='/'>Home</Link> // You can direct them to the regular homepage
            )}
            <Link className='nav-items' to='/profile'>Profile</Link>
            <button className='nav-items' onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link className='nav-items' to='/login'>Login</Link>
            <Link className='nav-items' to='/signup'>Register</Link>
          </>
        )}
        <Link className='nav-items' to='/cart'>Cart</Link>
      </div>
    </div>
  );
}

export default Navbar;
