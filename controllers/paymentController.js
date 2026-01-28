const axios = require('axios');
const Product = require('../models/Product');
const User = require('../models/User');
const transporter = require('../config/mailConfig');

/**
 * PAYMENT CONTROLLER - DUUNIAPAY INTEGRATION
 */

// 1. Initialiser l'achat d'un livre
exports.initiateBookPurchase = async (req, res) => {
    try {
        const { productId } = req.body;
        const user = req.user; // Authentifié via middleware protect

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: "Livre introuvable" });
        }

        // Génération d'une référence unique
        const externalId = `BOUQ-${Date.now()}-${user._id.toString().slice(-4)}`;

        // Payload pour DuuniaPay
        const payload = {
            merchant_id: process.env.DUUNIAPAY_MERCHANT_ID,
            amount: product.price,
            currency: "XOF",
            description: `Achat Agora : ${product.title}`,
            external_id: externalId,
            customer_name: user.name,
            customer_email: user.email,
            return_url: `${process.env.FRONTEND_URL}/shop/success`,
            cancel_url: `${process.env.FRONTEND_URL}/shop/cancel`,
            callback_url: `${process.env.BACKEND_URL}/api/payments/duunia-webhook`,
            metadata: {
                productId: product._id.toString(),
                userId: user._id.toString()
            }
        };

        const response = await axios.post(process.env.DUUNIAPAY_URL, payload, {
            headers: { 
                'Authorization': `Bearer ${process.env.DUUNIAPAY_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        // On renvoie l'URL de paiement fournie par DuuniaPay au frontend
        res.json({ 
            success: true, 
            paymentUrl: response.data.payment_url,
            reference: externalId 
        });

    } catch (err) {
        console.error("Erreur DuuniaPay Init:", err.response?.data || err.message);
        res.status(500).json({ error: "Échec de l'initialisation du paiement." });
    }
};

// 2. Webhook : Confirmation de paiement par DuuniaPay
exports.duuniaWebhook = async (req, res) => {
    try {
        // NOTE: Il est crucial de vérifier la signature HMAC ici selon la doc DuuniaPay
        const { status, external_id, metadata, amount } = req.body;

        if (status === 'COMPLETED' || status === 'SUCCESS') {
            const { productId, userId } = metadata;

            const user = await User.findById(userId);
            const product = await Product.findById(productId).populate('author', 'name');

            if (!user || !product) {
                return res.status(400).send("Entités introuvables");
            }

            // ENVOI DU LIVRE PAR EMAIL
            await transporter.sendMail({
                from: `"Agora Boutique" <${process.env.SMTP_USER}>`,
                to: user.email,
                subject: `📖 Merci pour votre achat : ${product.title}`,
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
                        <h2 style="color: #1e3a8a;">Merci pour votre confiance !</h2>
                        <p>Le paiement de <b>${amount} XOF</b> pour l'ouvrage suivant a été confirmé :</p>
                        <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                            <p style="margin: 0;"><strong>Titre :</strong> ${product.title}</p>
                            <p style="margin: 5px 0 0 0;"><strong>Auteur :</strong> ${product.author.name}</p>
                        </div>
                        <p>Vous pouvez télécharger votre livre numérique (PDF) en cliquant ci-dessous :</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${process.env.BACKEND_URL}${product.fileUrl}" 
                               style="background: #1e3a8a; color: white; padding: 15px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                               ⬇️ TÉLÉCHARGER LE LIVRE
                            </a>
                        </div>
                        <p style="font-size: 12px; color: #666;">ID Transaction : ${external_id}</p>
                    </div>
                `
            });

            console.log(`[PAIEMENT RÉUSSI] Produit: ${productId} - Client: ${user.email}`);
        }

        // Toujours répondre 200 à DuuniaPay pour stopper les tentatives de rappel
        res.status(200).send("Webhook Received");

    } catch (err) {
        console.error("Erreur Webhook DuuniaPay:", err);
        res.status(500).send("Internal Server Error");
    }
};