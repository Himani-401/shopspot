const jwt = require('jsonwebtoken');

const authenticate = (roles = []) => {
  // If roles is a string, convert it to an array for consistency
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization) {
      return res.status(401).json({ message: 'No token provided, authorization denied' });
    }

    const [scheme, bearerToken] = authorization.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !bearerToken) {
      return res.status(401).json({ message: 'Token format is incorrect. Use "Bearer <token>"' });
    }

    try {
      const decoded = jwt.verify(bearerToken, process.env.JWT_SECRET);
      req.user = decoded;

      if (roles.length && !roles.includes(decoded.role)) {
        return res.status(403).json({ message: 'Access denied: You do not have the required role' });
      }

      next();
    } catch (err) {
      // Handle specific JWT errors
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Token has expired' });
      }
      
      console.error('JWT verification failed:', err.message);
      return res.status(401).json({ message: 'Token is not valid' });
    }
  };
};

module.exports = authenticate;
