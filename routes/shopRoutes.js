const express = require('express');
const router = express.Router();
const { getProducts } = require('../controllers/shopController');
const { initiateMobileMoneyPayment, paymentCallback } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

// Boutique publique
router.get('/products', getProducts);

// Paiement (Achat)
router.post('/checkout/mobile-money', protect, initiateMobileMoneyPayment);

// Webhook pour le prestataire (sans protection JWT car appelé par FedaPay/CinetPay)
router.post('/payment/callback', paymentCallback);

module.exports = router;