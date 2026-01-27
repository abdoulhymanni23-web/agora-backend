const express = require('express');
const router = express.Router();
const editorController = require('../controllers/editorController');

// Import des middlewares de sécurité
const { protect } = require('../middleware/auth');
//const { restrictTo } = require('../middleware/roleMiddleware');

/**
 * Routes de l'Espace Éditeur
 * Toutes ces routes sont protégées : 
 * 1. L'utilisateur doit être connecté (protect)
 * 2. L'utilisateur doit avoir le rôle 'editor' ou 'admin' (restrictTo)
 */
//router.use(protect, restrictTo('editor', 'admin'));

// 1. & STATS : Gestion de la file d'attente et statistiques du dashboard
router.get('/manuscripts',protect, editorController.getManuscriptQueue);
router.get('/stats',protect, editorController.getDashboardStats);

// 2. WORKFLOW : Mise à jour du statut (Accepté, Refusé, etc.)
router.patch('/manuscripts/:id/status',protect, editorController.updateStatus);

// 3. ASSIGNATION : Gestion des réviseurs
router.post('/manuscripts/:id/assign',protect, editorController.assignReviewers);

// 4. IA : Lancement du screening automatique
router.post('/manuscripts/:id/screening',protect, editorController.runAIScreening);

// 6. DOI : Attribution d'un identifiant numérique
router.patch('/manuscripts/:id/doi', protect, editorController.assignDOI);

// 7. AUDIT : Récupération de l'historique (Audit Trail)
router.get('/manuscripts/:id/logs',protect, editorController.getManuscriptLogs);

// 8. VISUALISATION : Lien vers le fichier PDF
router.get('/manuscripts/:id/file-url',protect, editorController.getFileUrl);
router.get('/reviewers',protect, editorController.getReviewers);
module.exports = router;