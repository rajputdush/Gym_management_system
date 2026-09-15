const Plan = require('../models/Plan');

// Get All Plans
async function getAllPlans(req, res) {
    try {
        const plans = await Plan.find()
            .populate({
                path: 'discountTargetMembers',
                populate: { path: 'userId', select: 'name email' }
            })
            .sort({ createdAt: -1 });
        res.status(200).json(plans);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Create New Plan
async function createPlan(req, res) {
    const { name, duration, price, discountPercent, discountOffer, offerExpiryDate, discountTargetType, discountTargetMembers, description, status } = req.body;
    try {
        if (!name || !duration || price === undefined) {
            return res.status(400).json({ message: "Name, duration, and price are required" });
        }
        const plan = await Plan.create({
            name,
            duration: Number(duration),
            price: Number(price),
            discountPercent: Number(discountPercent) || 0,
            discountOffer: discountOffer || "",
            offerExpiryDate: offerExpiryDate ? new Date(offerExpiryDate) : null,
            discountTargetType: discountTargetType || "everyone",
            discountTargetMembers: Array.isArray(discountTargetMembers) ? discountTargetMembers : [],
            description: description || "",
            status: status || "active"
        });
        res.status(201).json({
            message: "Plan created successfully",
            plan
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Update Existing Plan
async function updatePlan(req, res) {
    try {
        const { id } = req.params;
        const { name, duration, price, discountPercent, discountOffer, offerExpiryDate, discountTargetType, discountTargetMembers, description, status } = req.body;
        const plan = await Plan.findById(id);
        if (!plan) {
            return res.status(404).json({ message: "Plan not found" });
        }

        if (name) plan.name = name;
        if (duration !== undefined) plan.duration = Number(duration);
        if (price !== undefined) plan.price = Number(price);
        if (discountPercent !== undefined) plan.discountPercent = Number(discountPercent);
        if (discountOffer !== undefined) plan.discountOffer = discountOffer;
        if (offerExpiryDate !== undefined) plan.offerExpiryDate = offerExpiryDate ? new Date(offerExpiryDate) : null;
        if (discountTargetType) plan.discountTargetType = discountTargetType;
        if (discountTargetMembers !== undefined) plan.discountTargetMembers = Array.isArray(discountTargetMembers) ? discountTargetMembers : [];
        if (description !== undefined) plan.description = description;
        if (status) plan.status = status;

        await plan.save();

        res.status(200).json({
            message: "Plan updated successfully",
            plan
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Delete Plan
async function deletePlan(req, res) {
    try {
        const { id } = req.params;
        const plan = await Plan.findById(id);
        if (!plan) {
            return res.status(404).json({ message: "Plan not found" });
        }
        await Plan.findByIdAndDelete(id);
        res.status(200).json({ message: "Plan deleted successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Apply Bulk Discount (All Plans or Selected Plans)
async function applyBulkDiscount(req, res) {
    try {
        const { target, planIds, discountPercent, discountOffer, offerExpiryDate, discountTargetType, discountTargetMembers, action } = req.body;

        let query = {};
        if (target === "selected" && Array.isArray(planIds) && planIds.length > 0) {
            query = { _id: { $in: planIds } };
        }

        const isClear = action === "clear";
        const updateData = isClear
            ? { discountPercent: 0, discountOffer: "", offerExpiryDate: null, discountTargetType: "everyone", discountTargetMembers: [] }
            : {
                discountPercent: Math.min(100, Math.max(0, Number(discountPercent) || 0)),
                discountOffer: discountOffer || "",
                offerExpiryDate: offerExpiryDate ? new Date(offerExpiryDate) : null,
                discountTargetType: discountTargetType || "everyone",
                discountTargetMembers: Array.isArray(discountTargetMembers) ? discountTargetMembers : []
            };

        const result = await Plan.updateMany(query, { $set: updateData });

        res.status(200).json({
            message: isClear
                ? `Cleared discount offer from ${result.modifiedCount} plan(s)`
                : `Applied ${updateData.discountPercent}% discount to ${result.modifiedCount} plan(s)`,
            result
        });
    } catch (error) {
        console.error("Error applying bulk discount:", error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = {
    getAllPlans,
    createPlan,
    updatePlan,
    deletePlan,
    applyBulkDiscount
};
