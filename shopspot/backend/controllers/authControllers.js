const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User'); // Import the User model

// Signup route with validation and improved error handling
const signup = async (req, res) => {
    const { username, email, password, role } = req.body;

    // Validation logic (using express-validator)
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        // Check if the user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create the user and save to the database
        const user = new User({
            username,
            email,
            password: hashedPassword,
            role, // Make sure the role is stored
        });

        await user.save();

        // Generate JWT token with user info
        const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // Send response with the token and role
        return res.status(201).json({ message: 'User registered successfully', token, role: user.role });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error while registering the user' });
    }
};

// Login route with improved error handling
const login = async (req, res) => {
    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        // Check if user exists
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found with this email' });
        }

        // Check if password is correct
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Generate JWT token with user information
        const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // Return the token and role
        return res.status(200).json({ message: 'Login successful', token, role: user.role });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error during login' });
    }
};

module.exports = { signup, login };
