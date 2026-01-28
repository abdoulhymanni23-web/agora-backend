const mongoose = require('mongoose');
// Dans models/Manuscript.js
const reviewSchema = new mongoose.Schema({
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
  rating: { type: Number, min: 1, max: 10 },
  comment: String,
  recommendation: { 
    type: String, 
    enum: ['accept', 'minor_revision', 'major_revision', 'reject'] 
  },
  submittedAt: Date
});
const ManuscriptSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, "Le titre est obligatoire"],
    trim: true 
  },
  subtitle: { type: String, trim: true },
  abstract: { 
    type: String, 
    required: [true, "Le résumé est obligatoire"] 
  },
  biography: { type: String },
  keywords: [{ type: String, trim: true }],
  domain: { type: String },
  publicationType: { 
    type: String, 
    enum: ['book', 'article'], 
    required: [true, "Le type de publication est requis"] 
  },
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true 
  },
  
  // STATUT : Aligné avec votre enum frontend ManuscriptStatus
  status: { 
    type: String, 
    enum: ['submitted', 'screening', 'under_review', 'revision_required', 'accepted', 'rejected', 'published'],
    default: 'submitted' 
  },

  // GESTION DU FICHIER
  fileUrl: { 
    type: String, 
    required: [true, "L'URL du fichier PDF est manquante"] 
  },

  // IDENTIFIANT UNIQUE INTERNATIONAL (Action 6)
  doi: { 
    type: String, 
    unique: true, 
    sparse: true // Permet d'avoir des manuscrits sans DOI avant acceptation
  },

  // PEER-REVIEW : Liste des réviseurs assignés (Action 3)
  assignedReviewers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // ANALYSE IA (Action 4)
  aiAnalysis: {
    keywords: [String],
    category: String,
    score: { type: Number, default: 0 },
    report: String, // Pour stocker le détail de l'analyse Gemini
    lastScreeningAt: Date
  },

  // VERSIONNAGE
  currentVersion: { 
    type: Number, 
    default: 1 
  },

  productRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },

  submittedAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  },
  // --- GESTION DU PAIEMENT ET FACTURATION ---
  payment: {
    transactionId: { 
      type: String, 
      unique: true, 
      sparse: true // Important pour ne pas bloquer les brouillons
    },
    operatorId: { type: String }, // ID de transaction mobile money / carte
    amount: { type: Number },
    currency: { type: String, default: 'XOF' },
    status: { 
      type: String, 
      enum: ['pending', 'paid', 'failed'], 
      default: 'pending' 
    },
    invoiceUrl: { type: String }, // Si vous décidez de stocker la facture sur Cloudinary plus tard
    paidAt: { type: Date }
  },

  // Ajustement de l'enum de statut pour inclure l'étape de paiement
  status: { 
    type: String, 
    enum: [
      'payment_pending', // L'utilisateur a cliqué sur soumettre mais n'a pas encore payé
      'submitted',       // Payé et reçu par l'éditeur
      'screening', 
      'under_review', 
      'revision_required', 
      'accepted', 
      'rejected', 
      'published'
    ],
    default: 'payment_pending' 
  },
  publicationData: {
    publishedAt: Date,
    journalId: String,
    volume: String,
    issue: String,
    pages: String,
    doi: String,
    price: Number,
    isbn: String,
    publisher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
},
  reviews: [reviewSchema],
  assignedReviewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Dans ManuscriptSchema
  reminderSent: { 
    type: Boolean, 
    default: false 
  },
}, { timestamps: true }); // Génère automatiquement createdAt et updatedAt

module.exports = mongoose.model('Manuscript', ManuscriptSchema);