const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {
    getEquipmentLogs,
    createEquipmentLog,
    updateEquipmentLog,
    getFeedbacks,
    createFeedback,
    addFeedbackNote,
    getAtRiskMembers
} = require('../controllers/operationsController');

router.get('/admin/equipment-logs', protect, authorizeRoles('admin', 'trainer'), getEquipmentLogs);
router.post('/admin/create-equipment-log', protect, authorizeRoles('admin'), createEquipmentLog);
router.patch('/admin/update-equipment-log/:id', protect, authorizeRoles('admin', 'trainer'), updateEquipmentLog);

router.get('/admin/feedback', protect, authorizeRoles('admin', 'trainer', 'member'), getFeedbacks);
router.post('/admin/create-feedback', protect, authorizeRoles('admin', 'trainer', 'member'), createFeedback);
router.patch('/admin/feedback/:id/note', protect, authorizeRoles('admin', 'trainer'), addFeedbackNote);

router.get('/admin/at-risk-members', protect, authorizeRoles('admin', 'trainer'), getAtRiskMembers);

module.exports = router;

