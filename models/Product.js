const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, unique: true },
  authors: [{ type: String, required: true }],
  discipline: {
    type: String,
    required: true,
    enum: ['Sociologie', 'Économie', 'Technologie', 'Médecine', 'Droit', 'Autre']
  },
  description: { type: String, required: true },
  coverImage: { type: String },

  pricing: {
    amount_xof: { type: Number, required: true },
    amount_usd: { type: Number, required: true }
  },

  formats: {
    digital: {
      available: { type: Boolean, default: true },
      fileUrl: { type: String },
      pages: Number
    },
    physical: {
      available: { type: Boolean, default: false },
      stock: { type: Number, default: 0 },
      weight: Number
    }
  },

  isbn: { type: String },
  publisher: { type: String, default: 'Agora International Publishing' },
  publishedDate: { type: Date, default: Date.now },

  isPublished: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false }
});

ProductSchema.pre('save', function () {
  if (this.isModified('title') || this.isNew) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
});

module.exports = mongoose.model('Product', ProductSchema);
