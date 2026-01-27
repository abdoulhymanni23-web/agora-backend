const express = require('express');
const router = express.Router();
const authorController = require('../controllers/authorController');
const { protect } = require('../middleware/auth'); // Votre middleware JWT

// Toutes les routes ici commencent par /api/author
router.get('/manuscripts', protect, authorController.getMyManuscripts);
router.get('/attestations', protect, authorController.getMyAttestations);

module.exports = router;