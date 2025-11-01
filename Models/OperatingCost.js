const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const operatingCostSchema = new Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    date: { type: Date, required: true },
    category: {
        type: String,
        enum: ["Rent", "Utility", "Payroll", "Other"],
        required: true
    },
    description: {
        type: String
    },
    staffId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users'
        // required: true,
    },
    amount: { type: Number, required: true },
    notes: { type: String }
})

const OperatingCostModel = mongoose.model('OperatingCost', operatingCostSchema);
module.exports = OperatingCostModel;