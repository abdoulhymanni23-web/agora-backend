const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  // Référence à l'acheteur
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },

  // Liste des articles achetés (Livres ou Services)
  items: [{
    product: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Product' 
    },
    title: String, // Copie du titre au moment de l'achat
    format: { 
      type: String, 
      enum: ['Digital', 'Physique', 'Service'], 
      required: true 
    },
    price: { type: Number, required: true }
  }],

  // Détails financiers
  totalAmount: { type: Number, required: true },
  currency: { 
    type: String, 
    enum: ['XOF', 'USD'], 
    default: 'XOF' 
  },

  // Statut et suivi du paiement
  paymentStatus: { 
    type: String, 
    enum: ['En attente', 'Payé', 'Échoué', 'Remboursé'], 
    default: 'En attente' 
  },
  paymentProvider: { 
    type: String, 
    enum: ['Stripe', 'FedaPay', 'CinetPay', 'PayPal', 'OrangeMoney'],
    required: true
  },
  transactionId: { type: String }, // ID retourné par le prestataire (ex: FedaPay)

  // Informations de livraison (uniquement pour les livres physiques)
  shippingAddress: {
    address: String,
    city: String,
    country: String,
    phone: String
  },

  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);