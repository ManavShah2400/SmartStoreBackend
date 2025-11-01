const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const SalesSchema = new Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    from: {
        type: Date,
        required: true
    },
    to: {
        type: Date,
        required: true
    },
    note: { type: String },
    sale: {
        type: Number,
        required: true
    }
}, {
    timestamps: true
});

const SalesModel = mongoose.model('Sale', SalesSchema);
module.exports = SalesModel;