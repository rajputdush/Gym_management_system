const generateInvoice = require("../utils/invoiceGenerater");
const generatePDFInvoice = require("../utils/invoicePdfGenerater");

const Payment = require("../models/Payment");
const Plan = require("../models/Plan");
const Member = require("../models/Member");
const User = require("../models/User");
const Notification = require("../models/Notification");

async function getPaymentDetails(paymentId) {
    const payment = await Payment.findById(paymentId);
    if (!payment) {
        throw new Error("Payment not found");
    }

    const member = await Member.findById(payment.memberId).populate("userId");
    if (!member) {
        throw new Error("Member not found");
    }

    const plan = await Plan.findById(payment.planId || member.planId);
    if (!plan) {
        throw new Error("Plan not found");
    }

    return { payment, member, plan };
}

async function getMemberWithPlan(memberId) {
    const member = await Member.findById(memberId).populate("userId");
    if(!member){
        throw new Error("Member not found");
    }
    const plan = await Plan.findById(member.planId);
    if(!plan){
        throw new Error("Plan not found")
    }
    return {member,plan};
}

function isPlanDiscountValidForMember(plan, memberId) {
    if (!plan || !plan.discountPercent || plan.discountPercent <= 0) return false;
    const now = new Date();
    if (plan.offerExpiryDate && new Date(plan.offerExpiryDate) < now) return false;
    if (plan.discountTargetType === "selected") {
        if (!plan.discountTargetMembers || !Array.isArray(plan.discountTargetMembers)) return false;
        const targetIds = plan.discountTargetMembers.map(m => (m._id || m).toString());
        if (!targetIds.includes(memberId.toString())) return false;
    }
    return true;
}

async function createPayment(req, res) {
    try {
        const {memberId} = req.params;
        const {member, plan} = await getMemberWithPlan(memberId);
        const {method} = req.body;

        const now = new Date();
        let baseDate = (member.expiryDate && new Date(member.expiryDate) > now) ? new Date(member.expiryDate) : now;
        const newExpiry = new Date(baseDate.getTime() + (plan.duration || 30) * 24 * 60 * 60 * 1000);

        const isOfferValid = isPlanDiscountValidForMember(plan, member._id);
        const originalPrice = plan.price || 0;
        const discountPercent = isOfferValid ? plan.discountPercent : 0;
        const isDiscounted = isOfferValid;
        const effectivePrice = isOfferValid
            ? Math.round(originalPrice * (1 - discountPercent / 100))
            : originalPrice;
        const savingsAmount = originalPrice - effectivePrice;

        member.expiryDate = newExpiry;
        member.status = 'active';
        member.isDiscounted = isDiscounted;
        await member.save();

        // Create payment
        const payment = await Payment.create({
            memberId: member._id,
            amount: effectivePrice,
            originalPrice,
            discountPercent,
            isDiscounted,
            savingsAmount,
            planId: plan._id,
            method: method || 'cash'
        });

        // Generate invoice object
        const invoice = generateInvoice(payment, member.userId, plan);

        const memberName = member.userId?.name || "Member";
        const notifTitle = isDiscounted ? "🎉 Discount Offer Claimed!" : "✅ Membership Activated";
        const notifMessage = isDiscounted
            ? `${memberName} claimed ${plan.name} plan at ${discountPercent}% OFF! Saved ₹${savingsAmount}.`
            : `${memberName} activated ${plan.name} plan at standard price ₹${effectivePrice}.`;

        const notification = await Notification.create({
            userId: member.userId?._id || member.userId,
            type: isDiscounted ? "claim_discount" : "claim_standard",
            title: notifTitle,
            message: notifMessage,
            meta: {
                planName: plan.name,
                amount: effectivePrice,
                originalPrice,
                savingsAmount,
                discountPercent,
                memberName
            }
        });

        res.status(201).json({
            message: notifMessage,
            invoice,
            payment,
            member,
            notification,
            claimDetails: {
                isDiscounted,
                discountPercent,
                originalPrice,
                effectivePrice,
                savingsAmount,
                planName: plan.name,
                expiryDate: newExpiry
            }
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function renewMyMembership(req, res) {
    try {
        const userId = req.user._id;
        const member = await Member.findOne({ userId }).populate('planId');
        if (!member) {
            return res.status(404).json({ message: "Member profile not found" });
        }

        const requestedPlanId = req.body.planId;
        let plan = member.planId;
        if (requestedPlanId) {
            const selectedPlan = await Plan.findById(requestedPlanId);
            if (selectedPlan) {
                plan = selectedPlan;
                member.planId = selectedPlan._id;
            }
        }

        if (!plan) {
            return res.status(400).json({ message: "No active membership plan selected to renew" });
        }

        const now = new Date();
        const expiry = member.expiryDate ? new Date(member.expiryDate) : null;
        const gracePeriodEnd = expiry ? new Date(expiry.getTime() + 3 * 24 * 60 * 60 * 1000) : now;

        if (member.status === 'inactive' || (expiry && now > gracePeriodEnd)) {
            member.status = 'inactive';
            await member.save();
            return res.status(403).json({
                message: "Your account is inactive because your membership was not renewed within 3 days. Only an Admin can activate your account."
            });
        }

        const { method } = req.body;

        let baseDate = (expiry && expiry > now) ? expiry : now;
        const newExpiry = new Date(baseDate.getTime() + (plan.duration || 30) * 24 * 60 * 60 * 1000);

        const isOfferValid = isPlanDiscountValidForMember(plan, member._id);
        const originalPrice = plan.price || 0;
        const discountPercent = isOfferValid ? plan.discountPercent : 0;
        const isDiscounted = isOfferValid;
        const effectivePrice = isOfferValid
            ? Math.round(originalPrice * (1 - discountPercent / 100))
            : originalPrice;
        const savingsAmount = originalPrice - effectivePrice;

        member.expiryDate = newExpiry;
        member.status = 'active';
        member.isDiscounted = isDiscounted;
        await member.save();

        const payment = await Payment.create({
            memberId: member._id,
            amount: effectivePrice,
            originalPrice,
            discountPercent,
            isDiscounted,
            savingsAmount,
            planId: plan._id,
            method: method || 'online'
        });

        const invoice = generateInvoice(payment, req.user, plan);

        const memberName = req.user.name || "Member";
        const notifTitle = isDiscounted ? "🎉 Discount Offer Claimed!" : "✅ Membership Renewed";
        const notifMessage = isDiscounted
            ? `${memberName} claimed ${plan.name} plan at ${discountPercent}% OFF! Saved ₹${savingsAmount}.`
            : `${memberName} renewed ${plan.name} plan at standard price ₹${effectivePrice}.`;

        const notification = await Notification.create({
            userId: req.user._id,
            type: isDiscounted ? "claim_discount" : "claim_standard",
            title: notifTitle,
            message: notifMessage,
            meta: {
                planName: plan.name,
                amount: effectivePrice,
                originalPrice,
                savingsAmount,
                discountPercent,
                memberName
            }
        });

        res.status(200).json({
            message: notifMessage,
            payment,
            invoice,
            member,
            notification,
            claimDetails: {
                isDiscounted,
                discountPercent,
                originalPrice,
                effectivePrice,
                savingsAmount,
                planName: plan.name,
                expiryDate: newExpiry
            }
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function downloadInvoice(req, res) {
    try {
        const { paymentId } = req.params;

        // Reuse common helper
        const { payment, member, plan } = await getPaymentDetails(paymentId);

        const invoice = generateInvoice(payment, member.userId, plan);

        // Send PDF response
        generatePDFInvoice(invoice, res);

    } catch (error) {
        console.error(error.message);

        if (error.message.includes("not found")) {
            return res.status(404).json({ message: error.message });
        }

        res.status(500).json({ message: "Server error" });
    }
}


async function getAllPayments(req, res) {
    try {
        const payments = await Payment.find()
            .sort({ createdAt: -1 })
            .populate({
                path: "memberId",
                populate: [
                    { path: "userId", select: "name email" },
                    { path: "planId", select: "name price duration" }
                ]
            })
            .populate("planId", "name price duration discountPercent discountOffer");
        res.status(200).json(payments);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function getDiscountGrowthAnalytics(req, res) {
    try {
        const members = await Member.find().populate("planId").populate("userId", "name email");
        const payments = await Payment.find().populate("planId");

        let discountedMembersCount = 0;
        let standardMembersCount = 0;

        members.forEach(m => {
            const hasDiscount = Boolean(m.isDiscounted === true);
            if (hasDiscount) {
                discountedMembersCount++;
            } else {
                standardMembersCount++;
            }
        });

        let totalDiscountedRevenue = 0;
        let totalStandardRevenue = 0;
        let totalSavingsClaimed = 0;

        const monthlyMap = {};

        payments.forEach(p => {
            if (p.status === "pending") return;

            const isDisc = Boolean(p.isDiscounted === true || (typeof p.discountPercent === 'number' && p.discountPercent > 0));
            const amt = p.amount || 0;
            const savings = p.savingsAmount || 0;

            if (isDisc) {
                totalDiscountedRevenue += amt;
                totalSavingsClaimed += Math.max(0, savings);
            } else {
                totalStandardRevenue += amt;
            }

            const monthKey = p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 7) : "Unknown";
            if (!monthlyMap[monthKey]) {
                monthlyMap[monthKey] = {
                    month: monthKey,
                    discountedClaims: 0,
                    standardClaims: 0,
                    discountedRevenue: 0,
                    standardRevenue: 0,
                    savings: 0
                };
            }

            if (isDisc) {
                monthlyMap[monthKey].discountedClaims += 1;
                monthlyMap[monthKey].discountedRevenue += amt;
                monthlyMap[monthKey].savings += Math.max(0, savings);
            } else {
                monthlyMap[monthKey].standardClaims += 1;
                monthlyMap[monthKey].standardRevenue += amt;
            }
        });

        const monthlyGrowth = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));

        res.status(200).json({
            discountedMembersCount,
            standardMembersCount,
            totalMembers: members.length,
            totalDiscountedRevenue,
            totalStandardRevenue,
            totalRevenue: totalDiscountedRevenue + totalStandardRevenue,
            totalSavingsClaimed,
            monthlyGrowth
        });
    } catch (error) {
        console.error("Error computing discount analytics:", error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = {
    createPayment,
    renewMyMembership,
    downloadInvoice,
    getAllPayments,
    getDiscountGrowthAnalytics
};
