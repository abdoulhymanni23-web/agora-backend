const Product = require('../models/Product');
const Manuscript = require('../models/Manuscript');

/**
 * SHOP CONTROLLER - Gestion de la Vitrine Publique
 */

// 1. Récupérer tous les produits avec filtres (Recherche, Catégorie, Prix)
exports.getAllProducts = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, sort } = req.query;
        let query = {};

        // Filtre par recherche (titre ou description)
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        // Filtre par catégorie (Domaine scientifique)
        if (category) {
            query.category = category;
        }

        // Filtre par prix
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        // Gestion du tri (Le plus récent, prix croissant/décroissant)
        let sortBy = { publishedAt: -1 };
        if (sort === 'price_asc') sortBy = { price: 1 };
        if (sort === 'price_desc') sortBy = { price: -1 };

        const products = await Product.find(query)
            .populate('author', 'name bio') // On récupère le nom et la bio de l'auteur
            .sort(sortBy);

        res.json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 2. Récupérer un produit spécifique par son ID
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('author', 'name bio')
            .populate('manuscriptId', 'abstract domain');

        if (!product) {
            return res.status(404).json({ success: false, message: "Livre introuvable" });
        }

        res.json({ success: true, data: product });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 3. Récupérer les produits phares (Featured) pour la page d'accueil
exports.getFeaturedProducts = async (req, res) => {
    try {
        const products = await Product.find({ featured: true })
            .limit(4)
            .populate('author', 'name');
            
        res.json({ success: true, data: products });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 4. Récupérer les catégories disponibles (pour les menus de filtres)
exports.getCategories = async (req, res) => {
    try {
        const categories = await Product.distinct('category');
        res.json({ success: true, data: categories });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 5. [ADMIN] Mettre à jour un produit (Prix, Image de couverture, Description)
exports.updateProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true, runValidators: true }
        );

        if (!product) return res.status(404).json({ message: "Produit non trouvé" });

        res.json({ success: true, message: "Mise à jour réussie", data: product });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 6. [ADMIN] Supprimer un produit de la boutique
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ message: "Produit non trouvé" });
        
        res.json({ success: true, message: "Livre retiré de la boutique" });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};