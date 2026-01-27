const express = require('express');
const router = express.Router();
const { 
  getProfile, 
  getAuthorDashboard, 
  updateProfile ,
  getUserById,
  deleteUser,
  updateUserRole,
  getAllUsers,
  registerUser
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// @route   GET /api/users/profile
// @desc    Obtenir les infos de l'utilisateur connecté
router.get('/profile', protect, getProfile);

// @route   GET /api/users/dashboard
// @desc    Tableau de bord : Manuscrits soumis + Livres achetés
router.get('/dashboard', protect, getAuthorDashboard);

// @route   PUT /api/users/profile
// @desc    Mettre à jour ses informations personnelles
router.put('/profile', protect, updateProfile);

router.get('/', protect, getAllUsers);
router.get('/:id', protect, getUserById);
router.delete('/:id', protect, deleteUser);
router.patch('/:id/role', protect, updateUserRole);
router.post('/register', protect, registerUser);
module.exports = router;