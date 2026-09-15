const Expense = require('../models/Expense');

async function getAllExpenses(req, res) {
    try {
        const expenses = await Expense.find().sort({ date: -1 });
        res.status(200).json(expenses);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function createExpense(req, res) {
    try {
        const { title, category, amount, notes, date } = req.body;
        if (!title || !category || !amount) {
            return res.status(400).json({ message: "Title, category, and amount are required" });
        }
        const expense = await Expense.create({
            title,
            category,
            amount: Number(amount),
            notes,
            date: date || new Date()
        });
        res.status(201).json({ message: "Expense logged successfully", expense });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function deleteExpense(req, res) {
    try {
        const { id } = req.params;
        await Expense.findByIdAndDelete(id);
        res.status(200).json({ message: "Expense deleted successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = { getAllExpenses, createExpense, deleteExpense };
