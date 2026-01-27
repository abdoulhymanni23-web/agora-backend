const User = require('../models/User');
const Manuscript = require('../models/Manuscript');
const Order = require('../models/Order');

// Récupérer le profil de l'utilisateur connecté
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la récupération du profil" });
  }
};


exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la récupération des utilisateurs" });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: "Utilisateur non trouvé" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la récupération de l'utilisateur" });
  }
};
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "Utilisateur non trouvé" });
    res.json({ message: "Utilisateur supprimé avec succès" });
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la suppression de l'utilisateur" });
  }
};
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role }, 
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la mise à jour du rôle de l'utilisateur" });
  }
};

exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, institution, role , status } = req.body;
    console.log(req.body);
    // Vérifier si l'utilisateur existe déjà
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ error: "Cet email est déjà utilisé" });
    
    // Créer l'utilisateur
    const user = await User.create({ name, email, password, institution, role, status }); 
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    });
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la création de l'utilisateur" });
  }
};
// Tableau de bord de l'auteur (Soumissions + Achats)
exports.getAuthorDashboard = async (req, res) => {
  try {
    // 1. Trouver tous les manuscrits soumis par cet auteur
    const manuscripts = await Manuscript.find({ author: req.user.id }).sort('-createdAt');

    // 2. Trouver tous les livres achetés (Commandes payées)
    const orders = await Order.find({ 
      user: req.user.id, 
      paymentStatus: 'Payé' 
    }).populate('items.product');

    res.json({
      manuscripts,
      myLibrary: orders.flatMap(order => order.items)
    });
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la génération du tableau de bord" });
  }
};

// Mettre à jour les informations de profil
exports.updateProfile = async (req, res) => {
  try {
    const { name, institution, bio } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, institution, bio } },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Mise à jour impossible" });
  }
};