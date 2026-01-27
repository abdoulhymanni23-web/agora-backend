const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('./models/Product');
const Journal = require('./models/Journal');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connecté pour le peuplement...");

    // 1. Nettoyer les anciennes données (Optionnel)
    await Product.deleteMany();
    await Journal.deleteMany();

    // 2. Créer un produit exemple
    await Product.create({
      title: "Manuel d'Économie Africaine",
      authors: ["Dr. Diallo", "Pr. Koulibaly"],
      discipline: "Économie",
      description: "Un ouvrage de référence sur les marchés émergents.",
      pricing: { amount_xof: 15000, amount_usd: 25 },
      formats: { digital: { available: true, fileUrl: "https://stockage.com/livre.pdf" } }
    });

    // 3. Créer une revue exemple
    await Journal.create({
      title: "Revue Internationale des Sciences Sociales",
      issn: "1234-5678",
      discipline: "Sociologie",
      volumes: [{
        volumeNumber: 1,
        year: 2024,
        issues: [{ issueNumber: 1, articles: [] }]
      }]
    });

    console.log("Base de données initialisée avec succès !");
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedData();