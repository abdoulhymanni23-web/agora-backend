const Product = require('../models/Product');
const Order = require('../models/Order');

// Récupérer tous les produits (avec filtres optionnels)
exports.getProducts = async (req, res) => {
  try {
    const { discipline } = req.query;
    const filter = discipline ? { discipline, isPublished: true } : { isPublished: true };
    const products = await Product.find(filter);
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la récupération des produits" });
  }
};

// Récupérer un seul produit par son ID
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Produit non trouvé" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Créer une commande (Avant paiement)
exports.createOrder = async (req, res) => {
  try {
    const { items, totalAmount, currency, provider } = req.body;
    
    const newOrder = new Order({
      user: req.user.id,
      items,
      totalAmount,
      currency,
      paymentProvider: provider,
      paymentStatus: 'En attente'
    });

    await newOrder.save();
    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ error: "Impossible de créer la commande" });
  }
};