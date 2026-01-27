const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Fonction pour créer un Token JWT
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Inscription d'un nouvel auteur
exports.register = async (req, res) => {
  try {
    const { name, email, password, institution,role } = req.body;
     console.log(req.body);
    // Vérifier si l'utilisateur existe déjà
    const userExists = await User.findOne({ email });
   
    if (userExists) return res.status(400).json({ error: "Cet email est déjà utilisé" });
    console.log(userExists);
    // Créer l'utilisateur
    const user = await User.create({ name, email, password, institution,role });
    
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role)
    });
  } catch (error) {
    res.status(500).json({ error: "Erreur lors de l'inscription" });
  }
};

// @desc    Connexion de l'utilisateur
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Trouver l'utilisateur
    const user = await User.findOne({ email });
    console.log(user);
    if (!user) return res.status(401).json({ error: "Identifiants invalides" });
    // Vérifier le mot de passe
    const isMatch = await bcrypt.compare(password, user.password);
   // console.log(isMatch);
    if (!isMatch) return res.status(401).json({ error: "Identifiants invalides" });

    res.json({
      _id: user._id,
      name: user.name,
      role: user.role,
      token: generateToken(user._id, user.role)
    });
  } catch (error) {
    res.status(500).json({ error: "Erreur lors de la connexion" });
  }
};