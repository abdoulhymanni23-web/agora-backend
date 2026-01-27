const express = require('express');
const router = express.Router();
const { addArticleToJournal,

  updateJournal,
  deleteJournal, createJournal,
 } = require('../controllers/journalController');
const Journal = require('../models/Journal');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/journals
// @desc    Récupérer la liste de toutes les revues (Public)
router.get('/', async (req, res) => {
  try {
    const journals = await Journal.find();
    res.json(journals);
  } catch (err) {
    res.status(500).json({ error: "Erreur lors de la récupération des revues" });
  }
});

// @route   GET /api/journals/:id
// @desc    Récupérer les détails d'une revue spécifique (Public)
router.get('/:id', async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    if (!journal) return res.status(404).json({ error: "Revue non trouvée" });
    res.json(journal);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
});
// routes/journalRoutes.js

// Ajouter un Volume à une revue
router.post('/:id/volumes', protect, async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    journal.volumes.push(req.body); // req.body contient volumeNumber et year
    await journal.save();
    res.status(201).json(journal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Ajouter un Numéro (Issue) à un Volume spécifique
router.post('/:id/volumes/:volNum/issues', async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    const volume = journal.volumes.find(v => v.volumeNumber === parseInt(req.params.volNum));
    if (!volume) return res.status(404).json({ error: "Volume non trouvé" });
    
    volume.issues.push(req.body); // req.body contient issueNumber
    await journal.save();
    res.status(201).json(journal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// routes/journalRoutes.js

// 1. Ajouter un numéro (Issue) à un volume
router.post('/:id/volumes/:volNum/issues', protect, async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    const volume = journal.volumes.find(v => v.volumeNumber === parseInt(req.params.volNum));
    if (!volume) return res.status(404).json({ error: "Volume non trouvé" });

    volume.issues.push({
      issueNumber: req.body.issueNumber,
      articles: []
    });
    
    await journal.save();
    res.status(201).json(journal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Clôturer/Publier un numéro
router.patch('/:id/volumes/:volNum/issues/:issueNum/publish', protect, async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    const volume = journal.volumes.find(v => v.volumeNumber === parseInt(req.params.volNum));
    const issue = volume.issues.find(i => i.issueNumber === parseInt(req.params.issueNum));
    
    issue.publishDate = new Date(); // Définit la date actuelle comme date de publication
    // Optionnel : Changer le statut des articles liés ici si nécessaire
    
    await journal.save();
    res.json(journal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
// @route   POST /api/journals/add-article
// @desc    Ajouter un article à un volume/numéro (Admin/Editeur uniquement)
router.post('/add-article', protect, authorize('Admin', 'Editeur'), addArticleToJournal);
router.post('/', protect, createJournal);
router.put('/:id', protect, updateJournal);
router.delete('/:id', protect, deleteJournal);
module.exports = router;