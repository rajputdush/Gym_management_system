const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {createPayment, renewMyMembership, downloadInvoice, getAllPayments, getDiscountGrowthAnalytics} = require('../controllers/paymentController');

router.get('/admin/payments', protect, authorizeRoles('admin'), getAllPayments);
router.get('/api/payments/discount-analytics', protect, getDiscountGrowthAnalytics);
router.post('/admin/member-payment/:memberId',protect,authorizeRoles('admin'),createPayment);
router.post('/member/renew-membership', protect, authorizeRoles('member'), renewMyMembership);
router.get('/invoice/:paymentId',downloadInvoice);

module.exports = router;

