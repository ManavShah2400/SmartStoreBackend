const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const inventorySchema = new Schema({
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    itemName: {
        type: String,
        required: true
    },
    sku: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    stock: {
        type: Number,
        default: 0
    },
    costPrice: {
        type: Number,
        required: true
    },
    threshold: {
        type: Number,
        default: null
    },
    status: {
        type: String,
        enum: ['In Stock', 'Low Stock', 'Out of Stock', 'Discontinued'],
        required: true
    },
}, {
    timestamps: true
})

inventorySchema.index({ storeId: 1, itemName: 1 }, { unique: true });

const InventoryModel = mongoose.model('Inventory', inventorySchema);
module.exports = InventoryModel;