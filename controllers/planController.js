const Plan = require('../models/Plan');

async function createPlan(req, res) {
    const { name, duration, price } = req.body;
    try {
        if (!name || !duration || !price) {
            return res.status(400).json({ message: "All fields are required" });
        }
        const plan = await Plan.create({
            name,
            duration,
            price
        })
        res.status(201).json({
            message: "Plan created successfully",
            plan
        });
    } catch (error) {
        console.error(error.message)
        res.status(500).json({ message: "Sever error" });
    }
}

module.exports = createPlan;