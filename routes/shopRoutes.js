const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { protect, restrictTo, authorize } = require('../middleware/auth');

// ROUTES PUBLIQUES
router.get('/', shopController.getAllProducts);
router.get('/featured', shopController.getFeaturedProducts);
router.get('/categories', shopController.getCategories);
router.get('/:id', shopController.getProductById);

// ROUTES ADMIN (Gestion de la boutique)
router.put('/:id', protect, authorize('admin'), shopController.updateProduct);
router.delete('/:id', protect, authorize('admin'), shopController.deleteProduct);

module.exports = router;