const Manuscript = require('../models/Manuscript');
const User = require('../models/User');
const { generatePublicationCertificate } = require('../services/certificateService');
const transporter = require('../config/nodemailer'); // Votre config SMTP corrigée
const { createLog } = require('../services/auditService');

/**
 * Publie officiellement un manuscrit accepté
 * Gère la mise en ligne (Journal ou Boutique) et l'envoi du certificat
 */
exports.publishManuscript = async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            journalId, 
            volume, 
            issue, 
            pages, 
            price, 
            isbn, 
            editionHouse 
        } = req.body;

        // 1. Récupération du manuscrit et de l'auteur
        const manuscript = await Manuscript.findById(id).populate('author');

        if (!manuscript) {
            return res.status(404).json({ message: "Manuscrit introuvable." });
        }

        if (manuscript.status !== 'accepted') {
            return res.status(400).json({ 
                message: "Seuls les manuscrits avec le statut 'accepted' peuvent être publiés." 
            });
        }

        // 2. Logique de Publication selon le type
        const isArticle = manuscript.documentType === 'article';
        let publicationDetails = {
            publishedAt: new Date(),
            publisher: req.user.id // L'admin qui valide la publication
        };

        if (isArticle) {
            // Logique Journal
            publicationDetails = {
                ...publicationDetails,
                journalId: journalId || manuscript.domain,
                volume: volume || "Vol. 1",
                issue: issue || "N° 1",
                pages: pages || "1-10",
                doi: `10.agora/${manuscript._id.toString().slice(-6)}` // Génération DOI fictif
            };
        } else {
            // Logique Livre / Boutique
            publicationDetails = {
                ...publicationDetails,
                price: price || 0,
                isbn: isbn || `ISBN-${Math.floor(Math.random() * 1000000000000)}`,
                editionHouse: editionHouse || "Agora Publishing House"
            };
            
            // Note : Ici on pourrait appeler un service Shop.createProduct(...)
        }

        // 3. Mise à jour du statut
        manuscript.status = 'published';
        manuscript.publicationData = publicationDetails;
        await manuscript.save();

        // 4. Génération du Certificat de Publication de Prestige
        const certData = {
            authorName: manuscript.author.name,
            title: manuscript.title,
            type: manuscript.documentType,
            date: new Date().toLocaleDateString('fr-FR'),
            manuscriptId: manuscript._id.toString().toUpperCase().slice(-8),
            doi: publicationDetails.doi || publicationDetails.isbn
        };

        const pdfBuffer = await generatePublicationCertificate(certData);

        // 5. Envoi du Mail de Félicitations avec le Certificat
        const dashboardUrl = `${process.env.FRONTEND_URL}/author-dashboard`;

        await transporter.sendMail({
            from: `"Agora Publishing" <${process.env.SMTP_USER}>`,
            to: manuscript.author.email,
            subject: `🎉 Publication Officielle : ${manuscript.title}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 15px; overflow: hidden;">
                    <div style="background: #1e3a8a; padding: 30px; text-align: center;">
                        <h1 style="color: white; margin: 0;">Félicitations !</h1>
                    </div>
                    <div style="padding: 30px; color: #333;">
                        <p>Cher(e) <b>${manuscript.author.name}</b>,</p>
                        <p>Nous avons l'immense plaisir de vous annoncer que votre manuscrit a été officiellement <b>publié</b>.</p>
                        
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 10px; margin: 20px 0;">
                            <p style="margin: 0; color: #1e3a8a; font-weight: bold;">${manuscript.title}</p>
                            <p style="margin: 10px 0 0 0; font-size: 13px; color: #64748b;">
                                Type : ${isArticle ? 'Article Scientifique' : 'Ouvrage Littéraire/Livre'}<br>
                                Date de publication : ${new Date().toLocaleDateString()}
                            </p>
                        </div>

                        <p>Vous trouverez ci-joint votre <b>Certificat de Publication officiel</b>. Votre travail est désormais accessible à la communauté scientifique et au grand public.</p>
                        
                        <div style="text-align: center; margin-top: 30px;">
                            <a href="${dashboardUrl}" style="background: #b8860b; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold;">Voir sur mon Dashboard</a>
                        </div>
                    </div>
                    <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 11px; color: #999;">
                        Agora International Publishing - Excellence & Innovation
                    </div>
                </div>
            `,
            attachments: [{
                filename: `Certificat_Publication_Agora_${certData.manuscriptId}.pdf`,
                content: Buffer.from(pdfBuffer)
            }]
        });

        // 6. Audit Log
        await createLog(id, req.user, `Manuscrit publié en tant que ${manuscript.documentType}. Certificat envoyé.`);

        res.json({ 
            success: true, 
            message: "Publication terminée avec succès.",
            data: { status: 'published', details: publicationDetails }
        });

    } catch (err) {
        console.error("Erreur Publication:", err);
        res.status(500).json({ error: "Une erreur est survenue lors de la publication." });
    }
};