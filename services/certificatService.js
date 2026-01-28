const { jsPDF } = require("jspdf");
const fs = require("fs");
const path = require("path");

exports.generateAttestationPDF = (data) => {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const { authorName, title, domain, manuscriptId, date } = data;

  // --- OPTION : CHARGEMENT DU LOGO  ---
  // On suppose que votre logo est dans un dossier 'assets' à la racine du backend
  let logoBase64 = "";
  try {
    const logoPath = path.join(__dirname, "../assets/logo/logo.png");
    const logoBuffer = fs.readFileSync(logoPath);
    logoBase64 = logoBuffer.toString('base64');
  } catch (err) {
    console.error("Logo non trouvé, génération sans logo");
  }

  // --- 1. FOND ET BORDURES ---
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, 277, 190);

  doc.setDrawColor(184, 134, 11);
  doc.setLineWidth(0.5);
  doc.rect(13, 13, 271, 184);

  // --- 2. EN-TÊTE AVEC LOGO ---
  if (logoBase64) {
    // addImage(data, format, x, y, width, height)
    doc.addImage(logoBase64, 'PNG', 133, 18, 30, 30); 
    // On descend le texte pour laisser de la place au logo
    var textY = 55;
  } else {
    var textY = 35;
  }

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(30, 58, 138);
  doc.text("AGORA INTERNATIONAL PUBLISHING", 148.5, textY, { align: "center" });
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100);
  doc.text("EXCELLENCE EN RECHERCHE ET DIFFUSION SCIENTIFIQUE", 148.5, textY + 7, { align: "center" });

  // --- 3. TITRE DU CERTIFICAT ---
  doc.setFont("times", "italic");
  doc.setFontSize(38);
  doc.setTextColor(184, 134, 11);
  doc.text("Attestation d'Acceptation", 148.5, 85, { align: "center" });

  // --- 4. CORPS DU TEXTE ---
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(60);
  doc.text("Par la présente, le Comité Éditorial certifie que le manuscrit intitulé :", 148.5, 105, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(0);
  const splitTitle = doc.splitTextToSize(`"${title.toUpperCase()}"`, 220);
  doc.text(splitTitle, 148.5, 118, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(60);
  doc.text("soumis par l'auteur", 148.5, 135, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.setTextColor(30, 58, 138);
  doc.text(authorName, 148.5, 148, { align: "center" });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(12);
  doc.text(`Dans le domaine : ${domain || "Recherche Scientifique"}`, 148.5, 158, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("A été rigoureusement évalué par les pairs et jugé conforme aux standards d'excellence académique d'Agora.", 148.5, 172, { align: "center" });

  // --- 5. BAS DE PAGE ET SIGNATURES ---
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`ID Manuscrit : ${manuscriptId}`, 20, 185);
  doc.text(`Fait le : ${date}`, 20, 192);

  // Sceau et Signature
  doc.setDrawColor(184, 134, 11);
  doc.setFillColor(255, 250, 240);
  doc.circle(250, 175, 12, 'FD');
  doc.setFontSize(7);
  doc.setTextColor(184, 134, 11);
  doc.text("AGORA\nOFFICIAL SEAL", 250, 174, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.setTextColor(30, 58, 138);
  doc.text("Le Directeur de Publication", 250, 160, { align: "center" });

  return doc.output("arraybuffer");
};