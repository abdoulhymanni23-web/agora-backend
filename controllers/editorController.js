const Manuscript = require('../models/Manuscript');
const AuditLog = require('../models/AuditLog');
const Attestation = require('../models/Attestation');
const User = require('../models/User');
const nodemailer = require('nodemailer');
const { generateAttestationPDF } = require('../services/certificatService');

const sendSuccessEmail = async (manuscript, author) => {
  const mailOptions = {
    from: `"Agora Editorial Board" <${process.env.SMTP_USER}>`,
    to: author.email,
    subject: `Félicitations : Votre manuscrit a été accepté ! [${manuscript.title}]`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 24px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #1e3a8a; padding: 40px 20px; text-align: center;">
          <h1 style="color: #fbbf24; margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">Acceptation Officielle</h1>
        </div>
        
        <div style="padding: 40px; color: #1e293b; line-height: 1.6;">
          <h2 style="color: #0f172a; font-size: 22px;">Cher/Chère ${author.name},</h2>
          
          <p>C'est avec un immense plaisir que nous vous informons que votre manuscrit intitulé :</p>
          <div style="background-color: #f8fafc; border-left: 4px solid #fbbf24; padding: 15px; margin: 20px 0; font-style: italic; font-weight: bold;">
            "${manuscript.title}"
          </div>
          
          <p>a été officiellement <strong>accepté pour publication</strong> après avoir passé avec succès toutes les étapes de révision par les pairs.</p>
          
          <p>Votre contribution scientifique apporte une valeur significative à notre catalogue. En reconnaissance de la qualité de votre travail, vous trouverez en pièce jointe votre <strong>Attestation de Reconnaissance</strong> signée par le comité éditorial.</p>

          <div style="text-align: center; margin: 40px 0;">
            <a href="${process.env.FRONTEND_URL}/dashboard" 
               style="background-color: #1e3a8a; color: white; padding: 15px 30px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(30, 58, 138, 0.3);">
              VOIR MA PUBLICATION
            </a>
          </div>

          <p style="font-size: 14px; color: #64748b;">L'étape suivante consiste en la mise en page finale de votre document avant sa mise en ligne dans la bibliothèque numérique Agora.</p>
        </div>

        <div style="background-color: #f1f5f9; padding: 25px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
          <strong>Agora International Publishing</strong><br>
          L'excellence au service de la recherche scientifique<br>
          © ${new Date().getFullYear()} Tous droits réservés.
        </div>
      </div>
    `
  };
  return mailOptions;
};
// 2. Définissez le transporteur AU SOMMET du fichier (Global Scope)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});
/**
 * Helper pour enregistrer une action dans l'Audit Trail
 */
const createLog = async (manuscriptId, user, action) => {
    console.log(user)
    await AuditLog.create({
        manuscriptId,
        userId: user.id,
        userName: `${user.name} (${user.email})`,
        action,
        timestamp: new Date()
    });
};
const generateReviewAssignmentEmail = (reviewerName, manuscriptTitle, dashboardUrl) => {
  return `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
      <div style="background-color: #1e3a8a; padding: 30px; text-align: center;">
        <img src="http://localhost:5000/assets/logo.png" alt="Agora Logo" style="width: 150px; margin-bottom: 10px;">
        <h1 style="color: #ffffff; font-size: 20px; margin: 0; letter-spacing: 1px; text-transform: uppercase;">Invitation à Expertise</h1>
      </div>

      <div style="padding: 40px; background-color: #ffffff;">
        <p style="color: #64748b; font-size: 14px; text-transform: uppercase; font-weight: bold; margin-bottom: 10px;">Comité Éditorial Agora</p>
        <h2 style="color: #0f172a; font-size: 24px; margin-top: 0;">Bonjour ${reviewerName},</h2>
        
        <p style="color: #334155; line-height: 1.6; font-size: 16px;">
          En raison de votre expertise reconnue dans le domaine, nous avons l'honneur de vous solliciter pour l'évaluation par les pairs du manuscrit suivant :
        </p>

        <div style="background-color: #f8fafc; border-left: 4px solid #b8860b; padding: 20px; margin: 25px 0;">
          <p style="color: #1e3a8a; font-weight: bold; font-size: 18px; margin: 0;">"${manuscriptTitle}"</p>
        </div>

        <p style="color: #334155; line-height: 1.6; font-size: 16px;">
          Le processus de révision est en <b>Double-Aveugle</b> (Double-Blind Review). Vous pouvez accéder au manuscrit anonymisé et soumettre votre rapport via votre portail dédié.
        </p>

        <div style="text-align: center; margin-top: 40px;">
          <a href="${dashboardUrl}" style="background-color: #1e3a8a; color: #ffffff; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(30, 58, 138, 0.2);">
            ACCÉDER AU PORTAIL RÉVISEUR
          </a>
        </div>
      </div>

      <div style="background-color: #f1f5f9; padding: 20px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">
          &copy; 2026 Agora International Publishing. Tous droits réservés.<br>
          Ceci est un message automatique, merci de ne pas y répondre directement.
        </p>
      </div>
    </div>
  `;
};
const editorController = {

    // 1. GESTION DE LA QUEUE (Liste avec pagination et tri)
    getManuscriptQueue: async (req, res) => {
        try {
            const { page = 1, limit = 5, sortKey = 'updatedAt', direction = 'desc' } = req.query;
            const sortOrder = direction === 'desc' ? -1 : 1;

            const manuscripts = await Manuscript.find()
                .sort({ [sortKey]: sortOrder })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            const total = await Manuscript.countDocuments();

            res.json({ manuscripts, total });
        } catch (error) {
            res.status(500).json({ message: "Erreur lors de la récupération de la file d'attente." });
        }
    },

    // 2. CHANGEMENT DE STATUT (Workflow Control)
    updateStatus: async (req, res) => {
        console.log(req.body);
        try {
            const { id } = req.params;
            const { status } = req.body;
            //console.log("Updating status to:", status);
            const manuscript = await Manuscript.findByIdAndUpdate(
                id,
                { status, updatedAt: new Date() },
                { new: true }
            );
            // 2. LOGIQUE SI ACCEPTÉ
            if (status === 'accepted') { // Assurez-vous que la string correspond à votre enum (ex: 'accepted' ou 'Accepté')
                console.log(manuscript.author);
                const author = await User.findById(manuscript.author);
                console.log("Author found:", author);
                // Génération du PDF d'attestation
                const certBuffer = await generateAttestationPDF({
                authorName: author.name,
                title: manuscript.title,
                date: new Date().toLocaleDateString('fr-FR')
                });
        
                // Préparation du mail de félicitations
                const mailOptions = await sendSuccessEmail(manuscript, author);
                
                // Ajout de la pièce jointe
                mailOptions.attachments = [{
                filename: `Attestation_Agora_${manuscript._id.toString().slice(-6)}.pdf`,
                content: Buffer.from(certBuffer)
                }];
        
                // Envoi asynchrone (ne bloque pas la réponse HTTP)
                transporter.sendMail(mailOptions).catch(err => console.error("Erreur envoi attestation:", err));
            }
            // Action Automatique : Créer attestation si accepté
            if (status === 'accepted') {
                await editorController.internalCreateAttestation(manuscript);
            }

            await createLog(id, req.user, `Statut changé en ${status.replace('_', ' ')}`);
            res.json(manuscript);
        } catch (error) {
            res.status(500).json({ message: "Erreur lors de la mise à jour du statut." });
        }
    },

    // 4. SCREENING IA (Simulation de résultat Gemini)
    runAIScreening: async (req, res) => {
        try {
            const { id } = req.params;
            // Ici, vous appelleriez normalement votre service Gemini
            const analysis = "Analyse IA : Score de pertinence 92%. Aucun plagiat détecté.";
            
            await createLog(id, req.user, "Screening IA effectué");
            res.json({ analysis });
        } catch (error) {
            res.status(500).json({ message: "Erreur lors de l'analyse IA." });
        }
    },

    // 5. GÉNÉRATION DE CERTIFICAT (Méthode Interne)
    internalCreateAttestation: async (manuscript) => {
        await Attestation.create({
            manuscriptId: manuscript._id,
            authorId: manuscript.authorId,
            title: manuscript.title,
            status: 'pending',
            createdAt: new Date()
        });
    },

    // 6. ATTRIBUTION DE DOI
    assignDOI: async (req, res) => {
        try {
            const { id } = req.params;
            const doi = `10.5555/agora.${id}.${Date.now().toString().slice(-4)}`;
            
            const updated = await Manuscript.findByIdAndUpdate(id, { doi }, { new: true });
            await createLog(id, req.user, `DOI assigné : ${doi}`);
            res.json(updated);
        } catch (error) {
            res.status(500).json({ message: "Erreur lors de l'assignation du DOI." });
        }
    },

    // 7. SUIVI DE L'AUDIT (Logs)
    getManuscriptLogs: async (req, res) => {
        try {
            const logs = await AuditLog.find({ manuscriptId: req.params.id }).sort({ timestamp: -1 });
            res.json(logs);
        } catch (error) {
            res.status(500).json({ message: "Erreur lors de la récupération des logs." });
        }
    },

    // 8. VISUALISATION (Lien fichier)
    getFileUrl: async (req, res) => {
        try {
            const manuscript = await Manuscript.findById(req.params.id);
            res.json({ url: manuscript.fileUrl });
        } catch (error) {
            res.status(500).json({ message: "Fichier introuvable." });
        }
    },

    // STATISTIQUES GLOBAL DU DASHBOARD
    getDashboardStats: async (req, res) => {
        try {
            const stats = await Manuscript.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]);
            
            // Formatage pour le frontend
            const formattedStats = {
                pending: 0,
                under_review: 0,
                revision: 0,
                accepted: 0
            };

            stats.forEach(s => {
                if(s._id === 'submitted') formattedStats.pending = s.count;
                if(s._id === 'under_review') formattedStats.under_review = s.count;
                if(s._id === 'revision_required') formattedStats.revision = s.count;
                if(s._id === 'accepted') formattedStats.accepted = s.count;
            });

            res.json(formattedStats);
        } catch (error) {
            res.status(500).json({ message: "Erreur stats." });
        }
    },
    // 1. Récupérer tous les réviseurs
    getReviewers: async (req, res) => {
        try {
        const reviewers = await User.find({ role: 'Reviewer' }).select('name  email');
        console.log(reviewers);
        res.json(reviewers);
        } catch (error) {
        res.status(500).json({ message: "Erreur lors de la récupération des réviseurs" });
        }
    },
    
    assignReviewers: async (req, res) => {
    try {
        const { id } = req.params;
        const { reviewerIds } = req.body;

        const manuscript = await Manuscript.findById(id).populate('author');
        if (!manuscript) return res.status(404).json({ error: "Manuscrit introuvable" });

        manuscript.assignedReviewers = reviewerIds;
        
        reviewerIds.forEach(revId => {
        const alreadyAssigned = manuscript.reviews.find(r => r.reviewer.toString() === revId);
        if (!alreadyAssigned) {
            manuscript.reviews.push({ reviewer: revId, status: 'pending' });
        }
        });

        manuscript.status = 'under_review';
        await manuscript.save();

        const dashboardUrl = `${process.env.FRONTEND_URL}/reviewer-dashboard`;

        for (const revId of reviewerIds) {
        const reviewer = await User.findById(revId);
        if (reviewer) {
            await transporter.sendMail({
            from: `"Agora Editorial" <${process.env.SMTP_USER}>`, // Utilisation de l'adresse autorisée
            to: reviewer.email,
            subject: `📜 Expertise Académique : ${manuscript.title}`,
            html: generateReviewAssignmentEmail(reviewer.name, manuscript.title, dashboardUrl)
            });
        }
        }
        await createLog(id, req.user, `Assigné à ${reviewerIds.length} réviseurs.`);
        res.json({ success: true, message: "Réviseurs notifiés avec élégance." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
    },
    // 2. Assigner et envoyer les mails
   /* assignReviewers: async (req, res) => {
        try {
        const { id } = req.params; // ID du manuscrit
        const { reviewerIds } = req.body; // Tableau d'IDs des réviseurs sélectionnés

        const manuscript = await Manuscript.findById(id).populate('author');
        const reviewers = await User.find({ _id: { $in: reviewerIds } });

        // Mise à jour du manuscrit
        manuscript.assignedReviewers = reviewerIds;
        manuscript.status = 'under_review';
        await manuscript.save();

        // Envoi des e-mails
        const emailPromises = reviewers.map(reviewer => {
            return transporter.sendMail({
            from: `"Agora Publishing" <${process.env.SMTP_USER}>`,
            to: reviewer.email,
            subject: `Invitation à la révision : ${manuscript.title}`,
            text: `Bonjour ${reviewer.firstName}, vous avez été assigné à la révision du manuscrit : ${manuscript.title}.`,
            attachments: [
                {
                filename: `Manuscrit_${id}.pdf`,
                path: manuscript.fileUrl // URL ou chemin local du fichier
                }
            ]
            });
        });

        await Promise.all(emailPromises);
        
        // Log d'audit
        await createLog(id, req.user, `Assigné à ${reviewers.length} réviseurs et emails envoyés.`);

        res.json({ message: "Réviseurs assignés et notifications envoyées." });
        } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Erreur lors de l'assignation." });
        }
    } */
    
};

module.exports = editorController;