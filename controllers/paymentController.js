const Order = require('../models/Order');
const axios = require('axios');

// @desc    Initialiser un paiement Mobile Money (via FedaPay par exemple)
exports.initiateMobileMoneyPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId).populate('user');
    if (!order) return res.status(404).json({ error: "Commande non trouvée" });
    // Exemple d'appel API pour FedaPay (Burkina Faso / Bénin / etc.)
    // Note : Tu devras configurer FEDAPAY_SECRET_KEY dans ton .env
    const response = await axios.post('https://api.fedapay.com/v1/transactions', {
      amount: order.totalAmount,
      currency: { iso: 'XOF' },
      description: `Paiement Agora - Commande ${orderId}`,
      customer: {
        firstname: order.user.name,
        email: order.user.email,
      },
      callback_url: "https://ton-site.com/api/shop/payment/callback" 
    }, {
      headers: { 'Authorization': `Bearer ${process.env.FEDAPAY_SECRET_KEY}` }
    });

    res.status(200).json({
      url: response.data.url, // URL de redirection vers le paiement mobile
      token: response.data.token
    });

  } catch (error) {
    console.error("Erreur paiement:", error.message);
    res.status(500).json({ error: "Erreur lors de l'initialisation du paiement" });
  }
};

// @desc    Webhook appelé par le prestataire de paiement pour confirmer la transaction
exports.paymentCallback = async (req, res) => {
  try {
    // La structure dépend du prestataire (FedaPay, CinetPay, Stripe)
    const { status, id_transaction, custom_metadata } = req.body;

    if (status === 'approved' || status === 'successful') {
      const orderId = custom_metadata.order_id;
      
      await Order.findByIdAndUpdate(orderId, {
        paymentStatus: 'Payé',
        transactionId: id_transaction
      });

      console.log(`✅ Commande ${orderId} payée avec succès.`);
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Erreur Webhook:", error);
    res.status(500).send("Erreur interne");
  }
};