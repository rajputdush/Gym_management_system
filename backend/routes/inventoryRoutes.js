const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const { getAllInventory, createInventory, sellInventory } = require('../controllers/inventoryController');

router.get('/admin/inventory', protect, authorizeRoles('admin', 'trainer'), getAllInventory);
router.post('/admin/create-inventory', protect, authorizeRoles('admin'), createInventory);
router.post('/admin/sell-inventory/:id', protect, authorizeRoles('admin', 'trainer'), sellInventory);

module.exports = router;
