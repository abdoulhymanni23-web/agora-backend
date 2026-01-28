const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Connexion MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("Connecté à MongoDB Agora"))
  .catch(err => console.error("Erreur de connexion DB:", err));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/manuscripts', require('./routes/manuscriptRoutes'));
app.use('/api/shop', require('./routes/shopRoutes'));
app.use('/api/journals', require('./routes/journalRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/author', require('./routes/authorRoutes'));
app.use('/api/editor', require('./routes/editorRoutes'));
const paymentRoutes = require('./routes/paymentRoutes');
const shopRoutes = require('./routes/shopRoutes');

app.use('/api/payments', paymentRoutes);
app.use('/api/shop', shopRoutes);
// Cette ligne rend le dossier "uploads" accessible publiquement
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Serveur lancé sur le port ${PORT}`));