import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Home';
import Shop from './components/Shop';
import About from './components/About';
import Login from './components/Login';
import Signup from './components/Signup';
import Profile from './components/Profile';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import CheckoutSuccess from './components/CheckoutSuccess';
import Admin from './components/Admin';
import ProductDetails from './components/ProductDetails';
import ThriftStorePage from './components/thrift/ThriftStorePage';
import ExploreMorePage from './components/thrift/ExploreMorePage';
import ContactPage from './components/ContactPage';
import ReviewPage from './components/ReviewPage';
import { CartProvider } from './components/thrift/CartContext';

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => (
    Boolean(localStorage.getItem('token') && localStorage.getItem('role'))
  ));
  const [role, setRole] = useState(() => localStorage.getItem('role')?.toLowerCase() || '');

  useEffect(() => {
    const syncAuthState = () => {
      const token = localStorage.getItem('token');
      const userRole = localStorage.getItem('role')?.toLowerCase() || '';
      setIsAuthenticated(Boolean(token && userRole));
      setRole(userRole);
    };

    window.addEventListener('shopspot-auth-change', syncAuthState);
    return () => window.removeEventListener('shopspot-auth-change', syncAuthState);
  }, []);

  return (
    <CartProvider>
      <Router>
        <div className="app">
          {isAuthenticated && <Navbar />} {/* Show Navbar only if authenticated */}
          
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
            <Route path="/signup" element={isAuthenticated ? <Navigate to="/" /> : <Signup />} />
            
            {/* Routes that require authentication */}
            <Route path="/" element={isAuthenticated ? <Home /> : <Navigate to="/login" />} />
            <Route path="/home" element={isAuthenticated ? <Home /> : <Navigate to="/login" />} />
            <Route path="/shop" element={isAuthenticated ? <Shop /> : <Navigate to="/login" />} />
            <Route path="/product/:id" element={isAuthenticated ? <ProductDetails /> : <Navigate to="/login" />} />
            <Route path="/about" element={isAuthenticated ? <About /> : <Navigate to="/login" />} />
            <Route path="/thrift" element={isAuthenticated ? <ThriftStorePage /> : <Navigate to="/login" />} />
            <Route path="/explore-more" element={isAuthenticated ? <ExploreMorePage /> : <Navigate to="/login" />} />
            <Route path="/contact" element={isAuthenticated ? <ContactPage /> : <Navigate to="/login" />} />
            <Route path="/review" element={isAuthenticated ? <ReviewPage /> : <Navigate to="/login" />} />
            
            {/* Protected Routes based on role */}
            <Route
              path="/profile"
              element={isAuthenticated && (role === 'shopper' || role === 'seller') ? <Profile /> : <Navigate to="/login" />}
            />
            <Route
              path="/cart"
              element={isAuthenticated && (role === 'shopper' || role === 'seller') ? <Cart /> : <Navigate to="/login" />}
            />
            <Route
              path="/checkout"
              element={isAuthenticated && (role === 'shopper' || role === 'seller') ? <Checkout /> : <Navigate to="/login" />}
            />
            <Route
              path="/checkout/success"
              element={isAuthenticated && (role === 'shopper' || role === 'seller') ? <CheckoutSuccess /> : <Navigate to="/login" />}
            />
            
            {/* Seller/Admin Route */}
            <Route
              path="/seller"
              element={isAuthenticated && role === 'seller' ? <Admin /> : <Navigate to="/login" />}
            />

            {/* Shopper Route */}
            <Route
              path="/shopper"
              element={isAuthenticated && role === 'shopper' ? <Home /> : <Navigate to="/home" />}
            />
          </Routes>

          {isAuthenticated && <Footer />} {/* Show Footer only if authenticated */}
        </div>
      </Router>
    </CartProvider>
  );
};

export default App;
