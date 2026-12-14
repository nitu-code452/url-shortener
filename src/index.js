require('dotenv').config();
require('express-async-errors'); // forwards errors from async routes to the error handler
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { router: linksRouter, redirect } = require('./routes/links');
const { apiLimiter } = require('./middleware/rateLimit');

const app = express();
app.set('trust proxy', 1); // correct client IPs for rate limiting behind a proxy (Render, Railway…)
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/links', apiLimiter, linksRouter);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/:code', (req, res, next) => redirect(req, res, next).catch(next));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`URL shortener running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });

module.exports = app;
