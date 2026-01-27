const { jsPDF } = require("jspdf");
const autotable =require("jspdf-autotable").default ;

const fs = require('fs');
const path = require('path');

const generateInvoicePDF = (data) => {
  const doc = new jsPDF();
  const { invoiceNumber, date, authorName, title, amount, currency } = data;

  // --- CHARGEMENT DU LOGO ---
  // On récupère le logo que tu as mis dans tes assets
  // Note : Assure-toi que le chemin correspond à ton architecture backend
  try {
    const logoPath = path.join(__dirname, '../assets/logo/logo.png');
    const logoData = fs.readFileSync(logoPath).toString('base64');
    const extension = logoPath.split('.').pop().toUpperCase(); // PNG ou JPG
    
    // Ajout du logo (x, y, largeur, hauteur)
    doc.addImage(logoData, extension, 14, 5, 30, 30);
  } catch (err) {
    console.error("Logo non trouvé pour la facture, continuation sans logo");
  }

  // --- DESIGN DE L'EN-TÊTE ---
  doc.setFillColor(30, 58, 138); // Bleu Agora
  doc.rect(50, 0, 160, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("AGORA INTERNATIONAL", 60, 25);
  doc.setFontSize(10);
  doc.text("Édition Scientifique & Diffusion", 60, 32);
  
  // --- INFOS FACTURE ---
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`FACTURE N° : ${invoiceNumber}`, 14, 55);
  doc.setFont("helvetica", "normal");
  doc.text(`Émise le : ${date}`, 14, 62);

  // --- INFOS CLIENT ---
  doc.setFillColor(245, 245, 245);
  doc.rect(14, 75, 182, 20, 'F');
  doc.setFont("helvetica", "bold");
  doc.text("DESTINATAIRE :", 20, 82);
  doc.setFont("helvetica", "normal");
  doc.text(`${authorName} - Auteur Agora`, 20, 89);

  // --- TABLEAU DES PRESTATIONS ---
  autotable(doc, {
    startY: 105,
    head: [['Description des services', 'Quantité', 'Prix Unitaire', 'Total']],
    body: [
      [
        `Frais de soumission et traitement (APC)\nArticle : "${title}"`, 
        '1', 
        `${amount} ${currency}`, 
        `${amount} ${currency}`
      ],
    ],
    headStyles: { fillColor: [30, 58, 138], halign: 'center' },
    columnStyles: {
      0: { cellWidth: 100 },
      3: { halign: 'right', fontStyle: 'bold' }
    },
    styles: { overflow: 'linebreak' }
  });

  // --- TOTAL ---
  const finalY = doc.lastAutoTable.finalY;
  doc.setFont("helvetica", "bold");
  doc.text(`TOTAL PAYÉ : ${amount} ${currency}`, 196, finalY + 15, { align: 'right' });

  // --- BAS DE PAGE ---
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("Agora International Publishing - Plateforme de publication académique", 105, 285, { align: 'center' });
  doc.text("Document généré numériquement - Vaut preuve de paiement", 105, 290, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
};

module.exports = { generateInvoicePDF };