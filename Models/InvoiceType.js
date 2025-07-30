const { required } = require('joi');
const mongoose = require('mongoose');

const InvoiceTypeSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
    },
    name: {
        type: String,
        required: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
});

const InvoiceTypeModel = mongoose.model('InvoiceType', InvoiceTypeSchema);
module.exports = InvoiceTypeModel;