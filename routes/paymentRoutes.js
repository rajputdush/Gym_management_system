const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {createPayment, downloadInvoice} = require('../controllers/paymentController');

router.post('/admin/member-payment/:memberId',protect,authorizeRoles('admin'),createPayment);
router.get('/invoice/:paymentId',downloadInvoice);

module.exports = router;

