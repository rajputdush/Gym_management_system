const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const { getAllExpenses, createExpense, deleteExpense } = require('../controllers/expenseController');

router.get('/admin/expenses', protect, authorizeRoles('admin'), getAllExpenses);
router.post('/admin/create-expense', protect, authorizeRoles('admin'), createExpense);
router.delete('/admin/delete-expense/:id', protect, authorizeRoles('admin'), deleteExpense);

module.exports = router;
