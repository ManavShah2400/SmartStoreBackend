const { required, boolean } = require('joi');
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
    masterList: {
        type: Boolean,
        default: false
    },
    streetAddress: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    staff: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
    }],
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