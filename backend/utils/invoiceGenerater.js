const generateInvoice = (payment,member,plan)=>{
    return{
        invoiceNumber: `INV-${Date.now()}`,
        paymentId: payment._id,
        memberName: member.name,
        email:member.email,
        plan:plan.name,
        amount:plan.price,
        paymentMethod:payment.method,
        date:new Date(),   
    };
};

module.exports = generateInvoice;
