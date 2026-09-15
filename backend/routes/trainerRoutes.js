const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {getAllTrainers,createTrainer,updateTrainerDetails,payTrainerSalary} = require('../controllers/trainerController');

router.get('/admin/trainers',protect,authorizeRoles('admin'),getAllTrainers);
router.post('/admin/create-trainer',protect,authorizeRoles('admin'),createTrainer);
router.patch('/admin/trainerUpdate/:id',protect,authorizeRoles('admin'),updateTrainerDetails);
router.post('/admin/pay-trainer-salary/:trainerId',protect,authorizeRoles('admin'),payTrainerSalary);

module.exports = router;
