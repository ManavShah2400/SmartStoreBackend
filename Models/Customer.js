const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const customerSchema = new Schema({
    storeId: {
        type: mongoose.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    name: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    driverLicense: String
})

customerSchema.index({ storeId: 1, phoneNumber: 1 }, { unique: true });

const CustomerModel = mongoose.model('Customer', customerSchema);
module.exports = CustomerModel;