const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const { getAllPlans, createPlan, updatePlan, deletePlan, applyBulkDiscount } = require('../controllers/planController');

// Public to authenticated users (admin, trainer, member)
router.get('/plans', protect, getAllPlans);

// Admin-specific management routes
router.get('/admin/plans', protect, authorizeRoles('admin'), getAllPlans);
router.post('/admin/create-plan', protect, authorizeRoles('admin'), createPlan);
router.patch('/admin/update-plan/:id', protect, authorizeRoles('admin'), updatePlan);
router.patch('/admin/bulk-discount', protect, authorizeRoles('admin'), applyBulkDiscount);
router.delete('/admin/delete-plan/:id', protect, authorizeRoles('admin'), deletePlan);

module.exports = router;
