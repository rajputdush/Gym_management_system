const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const createPlan = require('../controllers/planController');

router.post('/admin/create-plan',protect,authorizeRoles('admin'),createPlan);

module.exports = router;