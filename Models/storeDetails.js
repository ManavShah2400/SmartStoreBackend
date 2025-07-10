const { required } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;


const markupSchema = new mongoose.Schema({
    category: { type: String, required: true },
    markup: { type: Number, required: true } // Example: 0.25 for 25%
});

const storeDetailsSchema = new Schema({
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    businessType: {
        type: String,
        required: true
    },
    businessName: {
        type: String,
        required: true
    },
    streetAddress: {
        type: String,
        required: true,
    },
    city: {
        type: String,
        required: true,
    },
    state: {
        type: String,
        required: true,
    },
    zipCode: {
        type: String,
        required: true,
    },
    country: {
        type: String,
        required: true,
    },
    staff: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
    },
    markups: [markupSchema],
    defaultMarkup: {
        type: Number,
        default: 0.25
    }
}, {
    timestamps: true
})

const StoreDetailsModel = mongoose.model('Store', storeDetailsSchema);
module.exports = StoreDetailsModel;