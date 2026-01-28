const express = require('express');
const router = express.Router();
const publicationController = require('../controllers/publicationController');
const { protect, restrictTo, authorize } = require('../middleware/auth');

// Seuls les administrateurs ou éditeurs peuvent publier
router.post('/:id/publish', protect, authorize('admin', 'editor'), publicationController.publishManuscript);

module.exports = router;