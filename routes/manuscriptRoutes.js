const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { submitManuscript ,getReviewProgress, assignReviewers,getAssignedManuscripts,submitReview, handleCinetPayWebhook,handleFlutterwaveWebhook,handlePayDuuniaCallback,initiateSubmission} = require('../controllers/manuscriptController');
const { protect, authorize } = require('../middleware/auth');
// Cette route doit être publique (pas de middleware 'protect')
router.post('/webhook-cinetpay', handleCinetPayWebhook);
router.post('/webhook-flutterwave', handleFlutterwaveWebhook);
//router.post('/submit', protect, authorize('Auteur'), submitManuscript);
// On ajoute 'upload.single('file')' pour intercepter le fichier nommé "file"
router.post('/submit', protect, authorize('author'), upload.single('manuscript_file'), submitManuscript);
router.get('/author/me', protect, authorize('author'), require('../controllers/manuscriptController').getMyManuscripts);
router.get('/file-url/:id', protect, require('../controllers/manuscriptController').getManuscriptFileUrl);
// Route pour l'éditeur : Assigner des réviseurs
router.patch('/:id/assign', protect, authorize('editor', 'admin'),assignReviewers);

// Route pour le réviseur : Récupérer ses assignations
router.get('/assigned', protect, authorize('Reviewer'), getAssignedManuscripts);
/**
 * 1. ROUTES PUBLIQUES & WEBHOOKS
 * Ces routes ne nécessitent pas d'authentification par token (PayDuunia appelle le Webhook)
 */
router.post('/payduunia-callback', handlePayDuuniaCallback);

/**
 * 2. ROUTES AUTEURS (Utilisateurs connectés)
 */
// Initialisation d'une soumission avec upload du fichier
router.post('/initiate-submission', protect, upload.single('manuscript_file'),initiateSubmission);
// Route pour le réviseur : Soumettre une évaluation
router.post('/:id/review', protect, authorize('Reviewer'), submitReview);
router.get('/:id/review-progress', protect,getReviewProgress);
module.exports = router;