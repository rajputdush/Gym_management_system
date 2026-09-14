const generateInvoice = (payment,member,plan)=>{
    return{
        invoiceNumber: `INV-${Date.now()}`,
        memberName: member.name,
        email:member.email,
        plan:plan.name,
        amount:plan.price,
        paymentMethod:payment,
        date:new Date(),
    };
};

module.exports = generateInvoice;