const generateInvoice = require("../utils/invoiceGenerater");
const generatePDFInvoice = require("../utils/invoicePdfGenerater");

const Payment = require("../models/Payment");
const Plan = require("../models/Plan");
const Member = require("../models/Member");


async function getPaymentDetails(paymentId) {
    const payment = await Payment.findById(paymentId);
    if (!payment) {
        throw new Error("Payment not found");
    }

    const member = await Member.findById(payment.memberId).populate("userId");
    if (!member) {
        throw new Error("Member not found");
    }

    const plan = await Plan.findById(member.planId);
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

async function createPayment(req, res) {
    try {
        const {memberId} = req.params;
        const {member ,plan} = await getMemberWithPlan(memberId)
        const {method} = req.body;

        // Create payment
        const payment = await Payment.create({
            memberId: member._id,
            amount: plan.price, // always equal to plan price
            planId: plan._id,
            method
        });

        // Generate invoice object
        const invoice = generateInvoice(payment, member.userId, plan);

        res.status(201).json({
            message: "Payment successful",
            invoice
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


module.exports = {
    createPayment,
    downloadInvoice
};
