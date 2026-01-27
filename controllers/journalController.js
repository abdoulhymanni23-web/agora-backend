const Journal = require('../models/Journal');
// @desc    Créer une nouvelle revue
exports.createJournal = async (req, res) => {
  try {
    // On mappe les noms du frontend (pIssn, eIssn) vers le schéma si nécessaire
    // Ici, on peut simplifier en stockant les deux dans le champ issn ou adapter le schéma
    const newJournal = new Journal(req.body);
    const savedJournal = await newJournal.save();
    res.status(201).json(savedJournal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// @desc    Mettre à jour une revue
exports.updateJournal = async (req, res) => {
  try {
    const updatedJournal = await Journal.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedJournal) return res.status(404).json({ error: "Revue non trouvée" });
    res.json(updatedJournal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// @desc    Supprimer une revue
exports.deleteJournal = async (req, res) => {
  try {
    const journal = await Journal.findByIdAndDelete(req.params.id);
    if (!journal) return res.status(404).json({ error: "Revue non trouvée" });
    res.json({ message: "Revue supprimée avec succès" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// controllers/journalController.js

exports.addArticleToJournal = async (req, res) => {
  try {
    const { journalId, volumeNumber, issueNumber, articleData, manuscriptId } = req.body;

    const journal = await Journal.findById(journalId);
    if (!journal) return res.status(404).json({ error: "Journal non trouvé" });

    // Trouver le volume et l'issue
    const volume = journal.volumes.find(v => v.volumeNumber === volumeNumber);
    const issue = volume.issues.find(i => i.issueNumber === issueNumber);

    if (!issue) return res.status(404).json({ error: "Numéro (Issue) non trouvé" });

    // Ajouter l'article à la revue
    issue.articles.push({
      ...articleData,
      createdAt: new Date()
    });

    await journal.save();

    // OPTIONNEL : Si vous avez un modèle Manuscript, on le marque comme "Published"
    // await Manuscript.findByIdAndUpdate(manuscriptId, { status: 'Published' });

    res.status(200).json({ message: "Article indexé avec succès", journal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};