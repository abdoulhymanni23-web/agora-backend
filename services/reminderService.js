const cron = require('node-cron');
const Manuscript = require('../models/Manuscript');
const transporter = require('../config/mailConfig');

// Planification : S'exécute toutes les heures (0 * * * *)
cron.schedule('0 * * * *', async () => {
  console.log('--- Vérification des paiements en attente ---');
  
  try {
    // On cherche les manuscrits créés il y a plus de 24h et toujours en attente
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const pendingManuscripts = await Manuscript.find({
      status: 'payment_pending',
      createdAt: { $gte: twoDaysAgo, $lte: oneDayAgo },
      reminderSent: { $ne: true } // Pour ne pas harceler l'auteur plusieurs fois
    }).populate('author');

    for (const manuscript of pendingManuscripts) {
      await sendReminderEmail(manuscript);
      manuscript.reminderSent = true; // On marque comme envoyé
      await manuscript.save();
    }
  } catch (error) {
    console.error('Erreur lors du Cron Job de relance:', error);
  }
});

const sendReminderEmail = async (manuscript) => {
  const mailOptions = {
    from: `"Agora Support" <${process.env.SMTP_USER}>`,
    to: manuscript.author.email,
    subject: `Finalisez votre soumission : ${manuscript.title}`,
    html: `
      <div style="font-family: sans-serif; padding: 20px;">
        <h2>Bonjour ${manuscript.author.name},</h2>
        <p>Nous avons remarqué que vous avez commencé la soumission de votre manuscrit <strong>"${manuscript.title}"</strong>, mais que le paiement n'a pas été finalisé.</p>
        <p>Votre travail est précieux et nous serions ravis de l'étudier pour publication.</p>
        <div style="margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL}/dashboard" 
             style="background: #1e3a8a; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px;">
            Finaliser mon paiement maintenant
          </a>
        </div>
        <p>Si vous avez rencontré des difficultés techniques, n'hésitez pas à répondre à ce mail.</p>
        <p>L'équipe Agora International.</p>
      </div>
    `
  };
  return transporter.sendMail(mailOptions);
};