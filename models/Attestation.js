const mongoose = require('mongoose');

const AttestationSchema = new mongoose.Schema({
  manuscriptId: { type: mongoose.Schema.Types.ObjectId, ref: 'Manuscript', required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: String,
  journalName: String,
  issn: String,
  editorName: String,
  publishDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'signed'], default: 'pending' },
  signedAt: Date,
  pdfUrl: String // Lien vers le fichier généré (Cloudinary ou S3)
});

module.exports = mongoose.model('Attestation', AttestationSchema);