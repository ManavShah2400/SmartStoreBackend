const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const invoiceItemSchema = new Schema({}, { strict: false });

const invoiceSchema = new Schema({
    expense_id: { type: String, unique: true, required: true },
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    invoice_number: { type: String, required: true },
    category: { type: String, required: true },
    invoice_date: { type: String, required: true },
    company_name: { type: String, required: true },
    note: { type: String },
    payment_method: { type: String, required: true },
    // payment_date: { type: String, required: true },
    total_amount: { type: Number, required: true },
    status: {
        type: String,
        enum: ['Pending', 'Paid', 'Blocked'],
        required: true
    },
    invoice_items: [invoiceItemSchema], //Check this one (what it does)
    created_at: {
        type: Date,
        default: Date.now
    }
});

const InvoiceModel = mongoose.model('Invoice', invoiceSchema);
module.exports = InvoiceModel;
