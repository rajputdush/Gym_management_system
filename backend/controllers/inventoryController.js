const Inventory = require('../models/Inventory');

async function getAllInventory(req, res) {
    try {
        const items = await Inventory.find().sort({ createdAt: -1 });
        res.status(200).json(items);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function createInventory(req, res) {
    try {
        const { itemName, category, price, stockQuantity } = req.body;
        if (!itemName || !category || !price) {
            return res.status(400).json({ message: "Item name, category, and price are required" });
        }
        const item = await Inventory.create({
            itemName,
            category,
            price: Number(price),
            stockQuantity: Number(stockQuantity) || 0
        });
        res.status(201).json({ message: "Inventory item added", item });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function sellInventory(req, res) {
    try {
        const { id } = req.params;
        const { quantity } = req.body;
        const qty = Number(quantity) || 1;
        const item = await Inventory.findById(id);
        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }
        if (item.stockQuantity < qty) {
            return res.status(400).json({ message: "Insufficient stock" });
        }
        item.stockQuantity -= qty;
        item.soldCount += qty;
        await item.save();
        res.status(200).json({ message: "Retail sale completed", item });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = { getAllInventory, createInventory, sellInventory };
