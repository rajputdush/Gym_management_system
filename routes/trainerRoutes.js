const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {createTrainer,updateTrainerDetails} = require('../controllers/trainerController');

router.post('/admin/create-trainer',protect,authorizeRoles('admin'),createTrainer);
router.patch('/admin/trainerUpdate/:id',protect,authorizeRoles('admin'),updateTrainerDetails);

module.exports = router;