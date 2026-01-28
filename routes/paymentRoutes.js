const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

/**
 * ROUTAGE DES PAIEMENTS DUUNIAPAY
 */

// Route pour démarrer un achat (Nécessite d'être connecté)
router.post('/buy-book', protect, paymentController.initiateBookPurchase);

// Route Webhook (Appelée par les serveurs de DuuniaPay, pas de 'protect' ici)
// Note: Assurez-vous que cette route est exclue de toute vérification CSRF
router.post('/duunia-webhook', paymentController.duuniaWebhook);

module.exports = router;