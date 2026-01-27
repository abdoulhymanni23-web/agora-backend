const Manuscript = require('../models/Manuscript');
const Attestation = require('../models/Attestation');

exports.getMyManuscripts = async (req, res) => {
  try {
    console.log("User ID:", req.user.id);
    // req.user.id vient de votre middleware d'authentification (JWT)
    const manuscripts = await Manuscript.find({ author: req.user.id }).sort({ submittedAt: -1 });
    res.json(manuscripts);
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la récupération des manuscrits" });
  }
};

exports.getMyAttestations = async (req, res) => {
  try {
    // On récupère les attestations liées aux manuscrits de cet auteur
    const attestations = await Attestation.find({ authorId: req.user.id });
    res.json(attestations);
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la récupération des attestations" });
  }
  
};
exports.signAttestation = async (req, res) => {
  try {
    const attestation = await Attestation.findOneAndUpdate(
      { _id: req.params.id, authorId: req.user.id }, // Sécurité : l'auteur ne signe que la sienne
      { 
        status: 'signed', 
        signedAt: new Date() 
      },
      { new: true }
    );

    if (!attestation) return res.status(404).json({ message: "Attestation non trouvée" });

    res.json(attestation);
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la signature" });
  }
};
// controllers/authorController.js

exports.getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [active, published, pendingAtt] = await Promise.all([
      Manuscript.countDocuments({ author: userId, status: { $ne: 'published' } }),
      Manuscript.countDocuments({ author: userId, status: 'published' }),
      Attestation.countDocuments({ authorId: userId, status: 'pending' })
    ]);

    res.json({
      active,
      published,
      pendingAttestations: pendingAtt
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors du calcul des statistiques" });
  }
};