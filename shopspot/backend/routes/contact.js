const express = require('express');
const { rateLimit } = require('express-rate-limit');
const ContactMessage = require('../models/ContactMessage');

const router = express.Router();
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many messages submitted. Please try again later.' },
});

router.post('/', contactLimiter, async (req, res) => {
  const { name, email, subject, message } = req.body || {};
  const values = { name, email, subject, message };
  if (Object.values(values).some((value) => typeof value !== 'string' || !value.trim())) {
    return res.status(400).json({ message: 'All contact fields are required' });
  }

  if (name.length > 120 || email.length > 254 || subject.length > 160
    || message.length < 10 || message.length > 5000
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Please enter valid contact details and a message between 10 and 5000 characters' });
  }

  try {
    await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });
    res.status(201).json({ message: 'Your message has been received.' });
  } catch (error) {
    console.error('Error saving contact message:', error.message);
    res.status(500).json({ message: 'Unable to save your message. Please try again later.' });
  }
});

module.exports = router;
