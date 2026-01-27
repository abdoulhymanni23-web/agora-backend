const mongoose = require('mongoose');

const ArticleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  authors: [{ type: String }],
  abstract: String,
  doi: String,
  pdfUrl: String,
  pages: String
});

const IssueSchema = new mongoose.Schema({
  issueNumber: { type: Number, required: true },
  publishDate: { type: Date, default: Date.now },
  articles: [ArticleSchema]
});

const VolumeSchema = new mongoose.Schema({
  volumeNumber: { type: Number, required: true },
  year: { type: Number, required: true },
  issues: [IssueSchema]
});

// models/Journal.js
const JournalSchema = new mongoose.Schema({
  title: { type: String, required: true },
  pIssn: String, // Ajouté pour correspondre au frontend
  eIssn: String, // Ajouté pour correspondre au frontend
  publisherName: { type: String, default: 'ScholarStream Publishing' },
  websiteUrl: String,
  description: String,
  editorialPolicy: String,
  discipline: String,
  coverImage: String,
  volumes: [VolumeSchema],
  isIndexed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Journal', JournalSchema);