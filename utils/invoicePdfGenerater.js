const PDFDocument = require('pdfkit');

const generatePDFInvoice = (invoice,res) => {
    const doc = new PDFDocument();

    res.setHeader('content-Type', 'application/pdf');
    res.setHeader(
        'content-Deposition',
        `attachment; filname=${invoice.invoiceNumber}.pdf`
    );
    doc.pipe(res);

    doc.fontSize(20).text("Gym Invoice", { align: "center" });
    doc.moveDown();

    doc.fontSize(12).text(`Invoice No: ${invoice.invoiceNumber}`);
    doc.text(`Member: ${invoice.memberName}`);
    doc.text(`Email: ${invoice.email}`);
    doc.text(`Plan: ${invoice.plan}`);
    doc.text(`Amount: ₹${invoice.amount}`);
    doc.text(`Payment Method: ${invoice.paymentMethod}`);
    doc.text(`Date: ${invoice.date}`);

    doc.end();
};

module.exports = generatePDFInvoice;

