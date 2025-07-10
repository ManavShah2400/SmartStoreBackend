const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({}, { strict: false });

const invoiceSchema = new mongoose.Schema({
    invoice_type: String,
    total_invoice: String,
    invoice_items: [invoiceItemSchema],
    created_at: {
        type: Date,
        default: Date.now
    }
});

const InvoiceModel = mongoose.model('Invoice', invoiceSchema);
module.exports = InvoiceModel;
