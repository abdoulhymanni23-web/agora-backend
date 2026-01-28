const { GoogleGenerativeAI } = require("@google/generative-ai");
const Manuscript = require('../models/Manuscript');
const User = require('../models/User');
const Product = require('../models/Product');
const transporter = require('../config/mailConfig');
const { generateInvoicePDF } = require('../services/invoiceService');
// Initialisation de Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const { generateAttestationPDF } = require('../services/certificatService');
const axios = require('axios'); // <--- Ajoutez cette ligne
const paydunya = require('paydunya');

// Setup (avec clés .env)
const setup = new paydunya.Setup({
  masterKey: process.env.PAYDUNYA_MASTER_KEY,
  privateKey: process.env.PAYDUNYA_PRIVATE_KEY,
  publicKey: process.env.PAYDUNYA_PUBLIC_KEY,
  token: process.env.PAYDUNYA_TOKEN,
  mode: 'test' // ou 'live'
});

// Infos magasin
const store = new paydunya.Store({
  name: "Agora International Publishing",
  returnURL: `${process.env.FRONTEND_URL}/dashboard?status=success`,
  cancelURL: `${process.env.FRONTEND_URL}/dashboard?status=cancel`,
  callbackURL: `${process.env.BACKEND_URL}/api/manuscripts/paydunya-callback`
});

/**
 * LOGIQUE D'ENVOI DU PACK DE BIENVENUE (Confirmation + Facture)
 */
const sendWelcomePack = async (manuscript,author, transactionId, amount, currency) => {
  try {
    // 1. Génération de la facture
    const invoiceBuffer = generateInvoicePDF({
      invoiceNumber: `INV-${transactionId.slice(-6)}`,
      date: new Date().toLocaleDateString('fr-FR'),
      authorName: author.name,
      title: manuscript.title,
      amount: amount,
      currency: currency
    });

    // 2. Mail à l'Auteur
    await transporter.sendMail({
      from: `"Agora Publishing" <${process.env.SMTP_USER}>`,
      to: author.email,
      subject: `Confirmation de soumission & Facture : ${manuscript.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background-color: #1e3a8a; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Agora International</h1>
          </div>
          <div style="padding: 30px; color: #334155;">
            <h2 style="color: #0f172a;">Bonjour ${author.name},</h2>
            <p>Nous vous confirmons la réception de votre manuscrit intitulé : <strong>"${manuscript.title}"</strong>.</p>
            <p>Votre paiement a été validé et votre travail est désormais en phase de <strong>screening initial</strong>.</p>
            <p>Vous trouverez votre facture en pièce jointe.</p>
            <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">Accéder à mon Dashboard</a>
          </div>
        </div>`,
      attachments: [{ filename: `Facture_Agora.pdf`, content: invoiceBuffer }]
    });

    // 3. Mail à l'Éditeur
    await transporter.sendMail({
      from: `"Agora System" <${process.env.SMTP_USER}>`,
      to: 'ima.banoaga@agorapublishingedu.com',
      subject: `🚀 [PAYÉ] Nouvelle soumission : ${manuscript.title}`,
      html: `<p>Un nouveau manuscrit a été payé et soumis par <b>${author.name}</b>.</p>`,
      attachments: [{ filename: "manuscrit.pdf", path: manuscript.fileUrl }]
    });

  } catch (error) {
    console.error("Erreur pack de bienvenue:", error);
  }
};
const sendSuccessEmail = async (manuscript) => {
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
/**
 * Envoie un mail de confirmation de réception à l'auteur
 */
const sendConfirmationToAuthor = async (authorEmail, authorName, manuscriptTitle) => {
  const mailOptions = {
    from: `"Agora International" <${process.env.SMTP_USER}>`,
    to: authorEmail,
    subject: `Confirmation de réception : ${manuscriptTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #1e3a8a; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Agora International</h1>
        </div>
        <div style="padding: 30px; color: #334155;">
          <h2 style="color: #0f172a;">Bonjour ${authorName},</h2>
          <p>Nous vous confirmons la réception de votre manuscrit intitulé : <strong>"${manuscriptTitle}"</strong>.</p>
          <p>Votre travail est désormais entre les mains de notre équipe éditoriale pour la phase de <strong>screening initial</strong>.</p>
          
          <div style="background-color: #f8fafc; padding: 20px; border-radius: 12px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px;"><strong>Prochaine étape :</strong></p>
            <p style="margin: 5px 0 0 0; font-size: 14px;">Un éditeur va vérifier la conformité de votre document avant de l'envoyer en révision par les pairs (Peer-review).</p>
          </div>

          <p>Vous pouvez suivre l'avancement de votre soumission en temps réel sur votre tableau de bord chercheur.</p>
          
          <a href="${process.env.FRONTEND_URL}/dashboard" 
             style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Accéder à mon Dashboard
          </a>
        </div>
        <div style="background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
          &copy; ${new Date().getFullYear()} Agora International Publishing. Tous droits réservés.
        </div>
      </div>
    `
  };

  return transporter.sendMail(mailOptions);
};
/**
 * SOUMISSION D'UN MANUSCRIT
 * POST /api/manuscripts/submit
 */
/*exports.submitManuscript = async (req, res) => {
  try {
    const { 
      title, 
      subtitle, 
      abstract, 
      biography, 
      keywords, 
      domain, 
      pubType 
    } = req.body;
    console.log("Received Manuscript Submission:", req.body);
    // Le fichier est uploadé sur Cloudinary via le middleware 'upload'
    // Cloudinary renvoie l'URL dans req.file.path
    const fileUrl = req.file ? req.file.path : null;
    const fileName = req.file ? req.file.originalname : "manuscrit.pdf";
    if (!fileUrl) {
      return res.status(400).json({ 
        success: false, 
        message: "Échec de l'upload du fichier PDF sur Cloudinary." 
      });
    }

    // --- ANALYSE IA AVEC GEMINI ---
    // --- ANALYSE IA AVEC GEMINI (VERSION CORRIGÉE) ---
    let aiAnalysis = { keywords: [], category: domain, score: 0 };

    try {
      // Utilisation de gemini-1.5-flash ou gemini-pro
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      
      const prompt = `Analyse ce résumé scientifique : "${abstract}". 
      Retourne UNIQUEMENT un objet JSON valide : 
      {"keywords":["mot1", "mot2"], "category":"${domain}", "score": 80}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();
      
      // Extraction sécurisée du JSON
      const jsonMatch = text.match(/\{.*\}/s); // Trouve le premier bloc JSON dans le texte
      if (jsonMatch) {
        aiAnalysis = JSON.parse(jsonMatch[0]);
      }
    } catch (aiError) {
      console.error("Détails Erreur Gemini:", aiError.message);
      // On ne throw pas d'erreur ici pour que le manuscrit soit quand même enregistré en BDD
    }
    // --- CRÉATION DU MANUSCRIT ---
    const newManuscript = await Manuscript.create({
      title,
      subtitle,
      abstract,
      biography,
      domain,
      publicationType: pubType,
      // On transforme la chaîne "IA, Science, Tech" en tableau ["IA", "Science", "Tech"]
      keywords: keywords ? keywords.split(',').map(k => k.trim()) : aiAnalysis.keywords,
      fileUrl,
      author: req.user.id, // ID provenant du middleware 'protect'
      status: 'submitted',
      aiAnalysis: aiAnalysis
    });
    

    // --- ENVOI DE L'EMAIL À L'ÉDITEUR ---
    // On définit les options du mail
    const mailOptions = {
      from: `"Agora System" <${process.env.SMTP_USER}>`,
      to: 'ima.banoaga@agorapublishingedu.com', // L'adresse de votre équipe éditoriale
      subject: `[NOUVELLE SOUMISSION] - ${title}`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <h2 style="color: #1e3a8a;">Nouvelle soumission sur Agora</h2>
          <p><strong>Titre :</strong> ${title}</p>
          <p><strong>Domaine :</strong> ${domain}</p>
          <p><strong>Auteur ID :</strong> ${req.user.id}</p>
          <p><strong>Score IA :</strong> ${aiAnalysis.score}/100</p>
          <hr />
          <p>Le manuscrit est joint à cet email.</p>
        </div>
      `,
      attachments: [
        {
          filename: fileName,
          path: fileUrl // Nodemailer télécharge le fichier depuis Cloudinary automatiquement
        }
      ]
    };
    // Envoi du mail de confirmation à l'auteur
    //sendConfirmationToAuthor(authorEmail, authorName, title)
    //.catch(err => console.error("Erreur mail auteur:", err));
    // On envoie le mail (en tâche de fond pour ne pas bloquer la réponse client)
    transporter.sendMail(mailOptions).catch(err => console.error("Mail Error:", err));
    // --- RÉPONSE AU CLIENT ---
    res.status(201).json({
      success: true,
      message: "Manuscrit soumis avec succès",
      data: newManuscript
    });

  } catch (err) {
    console.error("Submit Error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Erreur lors de la soumission", 
      error: err.message 
    });
  }
};*/
/**
 * 1. INITIALISATION DE LA SOUMISSION (AVEC PAYDUUNIA)
 * Cette route reçoit le fichier, crée le manuscrit et renvoie le lien de paiement.
 */
exports.initiateSubmission = async (req, res) => {
  try {
    const { title, subtitle, abstract, biography, keywords, domain, pubType, authors, institution } = req.body;
    
    if (!req.file) return res.status(400).json({ success: false, message: "Fichier PDF manquant." });

    // Chemin local du fichier (Configuré via Multer)
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/manuscripts/${req.file.filename}`;

    // --- ANALYSE IA AVEC GEMINI ---
    let aiAnalysis = { keywords: [], score: 0 };
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Analyse ce résumé : "${abstract}". Retourne UNIQUEMENT un JSON: {"keywords":[], "score": 80}`;
      const result = await model.generateContent(prompt);
      const jsonMatch = result.response.text().match(/\{.*\}/s);
      if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
    } catch (e) { console.error("IA Error:", e.message); }

    // --- CRÉATION DU MANUSCRIT EN ATTENTE ---
    const newManuscript = await Manuscript.create({
      title, subtitle, abstract, biography, domain, institution,
      publicationType: pubType,
     // authors: authors ? JSON.parse(authors) : [],
      keywords: keywords ? keywords.split(',').map(k => k.trim()) : aiAnalysis.keywords,
      fileUrl,
      author: req.user.id,
      status: 'payment_pending', // Statut initial
      aiAnalysis
    });

    // --- PRÉPARATION FACTURE PAYDUNYA ---
   // Création de la facture PAR
    const invoice = new paydunya.CheckoutInvoice(setup, store);
    const amount = pubType === 'book' ? 150000 : 45000; // Montant en XOF
    invoice.addItem(`Soumission Agora : ${title}`, 1, amount, amount, "Frais éditoriaux");
    invoice.totalAmount = amount;
    invoice.addCustomData("manuscriptId", newManuscript._id.toString());

    invoice.create()
      .then(() => {
        res.status(201).json({
          success: true,
          paymentUrl: invoice.url,
          token: invoice.token
        });
      })
      .catch(err => {
        console.error("PayDunya create error:", err);
        res.status(500).json({ success: false, message: err.message });
      });


  } catch (err) {
    console.error("Init Error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * 2. WEBHOOK PAYDUUNIA (VALIDATION FINALE)
 * Appelé par PayDuunia une fois le paiement réussi.
 */
exports.handlePayDuuniaCallback = async (req, res) => {
  try {
    const { status, metadata, external_id, amount } = req.body;

    if (status === 'SUCCESS' || status === 'COMPLETED') {
      const manuscript = await Manuscript.findById(metadata.manuscriptId).populate('author');

      if (manuscript && manuscript.status === 'payment_pending') {
        manuscript.status = 'submitted';
        manuscript.payment = { transactionId: external_id, status: 'paid', amount: amount, paidAt: new Date() };
        await manuscript.save();

        // Envoi du Welcome Pack (Facture + Confirmation)
        await sendWelcomePack(manuscript, manuscript.author, external_id, amount, 'XOF');
      }
    }
    res.status(200).send("OK");
  } catch (err) {
    console.error("Webhook Error:", err);
    res.status(500).send("Error");
  }
};

/**
 * 4. MISE À JOUR DU STATUT ET PUBLICATION (BOUTIQUE OU JOURNAL)
 */
exports.updateStatusAndPublish = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, publishInShop, priceXOF } = req.body;

    const manuscript = await Manuscript.findByIdAndUpdate(id, { status }, { new: true }).populate('author');

    if (status === 'accepted') {
      // 1. Attestation PDF
      const certBuffer = await generateAttestationPDF({
        authorName: manuscript.author.name,
        title: manuscript.title,
        date: new Date().toLocaleDateString('fr-FR')
      });

      // 2. Email de félicitations
      await transporter.sendMail({
        from: `"Agora Editorial" <${process.env.SMTP_USER}>`,
        to: manuscript.author.email,
        subject: "Félicitations : Manuscrit Accepté !",
        attachments: [{ filename: "Attestation_Acceptation.pdf", content: certBuffer }]
      });

      // 3. Si c'est un livre et qu'on veut publier en boutique
      if (manuscript.publicationType === 'book' && publishInShop) {
        await Product.create({
          title: manuscript.title,
          author: manuscript.author._id,
          description: manuscript.abstract,
          price: priceXOF || 0,
          category: manuscript.domain,
          fileUrl: manuscript.fileUrl,
          manuscriptRef: manuscript._id
        });
      }
    }

    res.json({ success: true, manuscript });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
};
/**
 * SOUMISSION DU MANUSCRIT (Supporte Simulation & Live)
 */
exports.submitManuscript = async (req, res) => {
  try {
    const { title, subtitle, abstract, biography, keywords, domain, pubType, transaction_id, operator_id } = req.body;
    
    const fileUrl = req.file ? req.file.path : null;
    // On génère l'URL complète pour le frontend
    const fileUrls = `${req.protocol}://${req.get('host')}/uploads/manuscripts/${req.file.filename}`;
    if (!fileUrl) return res.status(400).json({ success: false, message: "Fichier manquant." });
    
    // Mode Simulation detecté par l'ID de transaction
    const isSimulation = transaction_id?.startsWith('SIMUL-');
    console.log("Mode Simulation:", isSimulation);
    // --- ANALYSE IA GEMINI ---
    let aiAnalysis = { keywords: [], category: domain, score: 0 };
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Analyse ce résumé scientifique : "${abstract}". Retourne UNIQUEMENT un JSON : {"keywords":["mot1"], "category":"${domain}", "score": 80}`;
      const result = await model.generateContent(prompt);
      const jsonMatch = result.response.text().match(/\{.*\}/s);
      if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
    } catch (e) { console.error("IA Error:", e.message); }

    // --- CRÉATION BDD ---
    const newManuscript = await Manuscript.create({
      title, subtitle, abstract, biography, domain,
      publicationType: pubType,
      keywords: keywords ? keywords.split(',').map(k => k.trim()) : aiAnalysis.keywords,
      fileUrl: fileUrls,
      author: req.user.id,
      status: isSimulation ? 'submitted' : 'payment_pending',
      payment: {
        transactionId: transaction_id,
        status: isSimulation ? 'paid' : 'pending',
        amount: pubType === 'book' ? 150000 : 45000
      },
      aiAnalysis
    });
    // Si simulation, on déclenche les mails immédiatement
    if (isSimulation) {
      const manuscriptPopulated = await Manuscript.findById(newManuscript._id).populate('author');
      const author= await User.findById(manuscriptPopulated.author);
      await sendWelcomePack(manuscriptPopulated,author, transaction_id, 150, 'USD');
    }
    res.status(201).json({ success: true, data: newManuscript });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.handleCinetPayWebhook = async (req, res) => {
  try {
    const { cpm_trans_id, cpm_site_id } = req.body;

    // 1. Vérification sécurisée
    const verifyUrl = 'https://api-checkout.cinetpay.com/v2/payment/check';
    const verification = await axios.post(verifyUrl, {
      apikey: 'VOTRE_API_KEY_CINETPAY', 
      site_id: cpm_site_id,
      transaction_id: cpm_trans_id
    });

    if (verification.data.code === '00' && verification.data.data.status === 'ACCEPTED') {
      
      // 2. Trouver le manuscrit correspondant
      const manuscript = await Manuscript.findOne({ "payment.transactionId": cpm_trans_id }).populate('author');

      if (manuscript && manuscript.status === 'payment_pending') {
        // 3. Valider le manuscrit
        manuscript.status = 'submitted';
        manuscript.payment.status = 'paid';
        manuscript.payment.paidAt = new Date();
        await manuscript.save();

        // 4. GÉNÉRATION FACTURE
        const invoiceBuffer = generateInvoicePDF({
          invoiceNumber: `INV-${cpm_trans_id.slice(-6)}`,
          date: new Date().toLocaleDateString(),
          authorName: manuscript.author.name,
          title: manuscript.title,
          amount: manuscript.payment.amount,
          currency: 'XOF'
        });

        // 5. ENVOI DES MAILS (Auteur + Éditeur)
        // Mail Auteur avec Facture
        await transporter.sendMail({
          from: `"Agora Billing" <${process.env.SMTP_USER}>`,
          to: manuscript.author.email,
          subject: `Facture & Confirmation - ${manuscript.title}`,
          attachments: [{ filename: `Facture_Agora.pdf`, content: invoiceBuffer }]
        });

        // Mail Éditeur avec Manuscrit
        await transporter.sendMail({
          from: `"Agora System" <${process.env.SMTP_USER}>`,
          to: 'ima.banoaga@agorapublishingedu.com',
          subject: `[PAYÉ] Nouveau Manuscrit : ${manuscript.title}`,
          attachments: [{ filename: "manuscrit.pdf", path: manuscript.fileUrl }]
        });
      }
    }
    res.status(200).send('OK');
  } catch (error) {
    res.status(500).send('Error');
  }
};
exports.getManuscriptFileUrl = async (req, res) => {
  try {
    const { id } = req.params;
    const manuscript = await Manuscript.findById(id);

    if (!manuscript) {
      return res.status(404).json({ message: "Manuscrit non trouvé" });
    }

    res.json({ fileUrl: manuscript.fileUrl });
  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la récupération de l'URL du fichier" });
  }
};
/**
 * MISE À JOUR DU STATUT ET PUBLICATION EN BOUTIQUE
 * PATCH /api/manuscripts/:id/status
 */
exports.updateStatusAndPublish = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, publishInShop, priceXOF, priceUSD } = req.body;

    // 1. Mise à jour du manuscrit
    const manuscript = await Manuscript.findByIdAndUpdate(
      id, 
      { status }, 
      { new: true }
    ).populate('author', 'name email');

    if (!manuscript) {
      return res.status(404).json({ message: "Manuscrit non trouvé" });
    }
    // 2. LOGIQUE SI ACCEPTÉ
    if (status === 'accepted') { // Assurez-vous que la string correspond à votre enum (ex: 'accepted' ou 'Accepté')
      // Génération du PDF d'attestation
      const certBuffer = await generateAttestationPDF({
        authorName: manuscript.author.name,
        title: manuscript.title,
        date: new Date().toLocaleDateString('fr-FR')
      });

      // Préparation du mail de félicitations
      const mailOptions = await sendSuccessEmail(manuscript);
      
      // Ajout de la pièce jointe
      mailOptions.attachments = [{
        filename: `Attestation_Agora_${manuscript._id.toString().slice(-6)}.pdf`,
        content: Buffer.from(certBuffer)
      }];

      // Envoi asynchrone (ne bloque pas la réponse HTTP)
      transporter.sendMail(mailOptions).catch(err => console.error("Erreur envoi attestation:", err));
    }
    // 2. Si accepté et option de publication cochée
    if (status === 'Accepté' && publishInShop) {
      
      const newProduct = await Product.create({
        title: manuscript.title,
        authors: [manuscript.author.name], // Récupéré via populate
        discipline: manuscript.domain || 'Général',
        description: manuscript.abstract,
        pricing: { 
          amount_xof: priceXOF || 0, 
          amount_usd: priceUSD || 0 
        },
        formats: { 
          digital: { 
            available: true, 
            fileUrl: manuscript.fileUrl 
          } 
        },
        manuscriptRef: manuscript._id
      });

      return res.json({ 
        message: "Manuscrit accepté et publié dans la boutique", 
        manuscript, 
        product: newProduct 
      });
    }

    res.json({ 
      message: `Statut mis à jour : ${status}`, 
      manuscript 
    });

  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * RÉCUPÉRER TOUS LES MANUSCRITS (ADMIN/REVIEWER)
 */
exports.getAllManuscripts = async (req, res) => {
  try {
    const manuscripts = await Manuscript.find().populate('author', 'name email');
    res.json({ success: true, data: manuscripts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/**
 * RÉCUPÉRER MES MANUSCRITS (AUTEUR)
 */
exports.getMyManuscripts = async (req, res) => {
  console.log("User ID:", req.user.id);
  try {
    const manuscripts = await Manuscript.find({ author: req.user.id });
    res.json({ success: true, data: manuscripts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.handleFlutterwaveWebhook = async (req, res) => {
  // Flutterwave envoie une signature secrète pour vérifier l'origine
  const secretHash = process.env.FLW_SECRET_HASH;
  const signature = req.headers["verif-hash"];

  if (!signature || signature !== secretHash) {
    return res.status(401).send("Non autorisé");
  }

  const { tx_ref, status, amount, customer } = req.body;

  if (status === "successful") {
    // 1. Trouver le manuscrit avec le transactionId (tx_ref)
    const manuscript = await Manuscript.findOne({ "payment.transactionId": tx_ref }).populate('author');
    if (manuscript && manuscript.status === 'payment_pending') {
       // --- LOGIQUE IDENTIQUE AU WEBHOOK CINETPAY ---
       // 2. Mettre à jour statut
       // 3. Générer Facture PDF
       // 4. Envoyer Emails (Auteur + Éditeur)
    }
  }
  res.status(200).send("Webhook reçu");
};

// controllers/manuscriptController.js

exports.assignReviewers = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewerIds } = req.body; // Tableau d'IDs d'utilisateurs (réviseurs)

    const manuscript = await Manuscript.findById(id).populate('author');
    
    // Ajouter les réviseurs à la liste d'assignation
    manuscript.assignedReviewers = reviewerIds;
    
    // Créer des entrées de review vides
    reviewerIds.forEach(revId => {
      const alreadyAssigned = manuscript.reviews.find(r => r.reviewer.toString() === revId);
      if (!alreadyAssigned) {
        manuscript.reviews.push({ reviewer: revId, status: 'pending' });
      }
    });

    manuscript.status = 'under_review';
    await manuscript.save();

    // NOTIFICATION DES RÉVISEURS
    for (const revId of reviewerIds) {
      const reviewer = await User.findById(revId);
      console.log("Notifying Reviewer:", reviewer.email);
      await transporter.sendMail({
        from: `"Agora Editorial" <${process.env.SMTP_USER}>`,
        to: reviewer.email,
        subject: `Invitation à réviser : ${manuscript.title}`,
        html: `
          <h3>Bonjour ${reviewer.name},</h3>
          <p>Vous avez été sollicité pour évaluer le manuscrit suivant : <b>${manuscript.title}</b>.</p>
          <p>Connectez-vous à votre espace réviseur pour accéder au document et soumettre votre évaluation.</p>
          <a href="${process.env.FRONTEND_URL}/reviewer-dashboard">Accéder au Dashboard</a>
        `
      });
    }
    // Log d'audit
        await createLog(id, req.user, `Assigné à ${reviewerIds.length} réviseurs et emails envoyés.`);
    res.json({ success: true, message: "Réviseurs assignés et notifiés." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.submitReview = async (req, res) => {
  try {
    const { id } = req.params; // ID du manuscrit
    const { rating, comment, recommendation } = req.body;
    const reviewerId = req.user.id;

    const manuscript = await Manuscript.findById(id);
    
    // Trouver la review correspondante pour ce réviseur
    const reviewIndex = manuscript.reviews.findIndex(
      r => r.reviewer.toString() === reviewerId
    );

    if (reviewIndex === -1) return res.status(403).json({ message: "Non assigné." });

    // Mettre à jour la review
    manuscript.reviews[reviewIndex].rating = rating;
    manuscript.reviews[reviewIndex].comment = comment;
    manuscript.reviews[reviewIndex].recommendation = recommendation;
    manuscript.reviews[reviewIndex].status = 'completed';
    manuscript.reviews[reviewIndex].submittedAt = new Date();

    await manuscript.save();

    // Optionnel : Alerter l'éditeur si toutes les reviews sont terminées
    const allDone = manuscript.reviews.every(r => r.status === 'completed');
    if (allDone) {
       // Envoyer un mail à l'éditeur : "Le manuscrit X est prêt pour décision finale"
    }

    res.json({ success: true, message: "Évaluation soumise avec succès." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAssignedManuscripts = async (req, res) => {
  try {
    // On cherche les manuscrits où l'ID du réviseur apparaît dans assignedReviewers
    const assignments = await Manuscript.find({
      assignedReviewers: req.user.id
    }).select('title abstract status createdAt');
    
    res.json({ success: true, data: assignments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getReviewProgress = async (req, res) => {
  try {
    const manuscript = await Manuscript.findById(req.params.id)
      .populate('reviews.reviewer', 'name'); // Juste pour vérifier, mais on ne l'enverra pas

    // On ne renvoie que ce que l'auteur est autorisé à voir
    const authorView = {
      status: manuscript.status,
      averageRating: manuscript.reviews.length > 0 
        ? (manuscript.reviews.reduce((acc, curr) => acc + curr.rating, 0) / manuscript.reviews.length).toFixed(1)
        : null,
      comments: manuscript.reviews
        .filter(r => r.status === 'completed')
        .map(r => r.comment) // Uniquement le commentaire public ("author-facing")
    };

    res.json(authorView);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};