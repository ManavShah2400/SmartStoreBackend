const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const masterInventorySchema = new Schema({
    storeId: {
        type: String,   // <--- change this line
        required: true
    },
    pos_item_name: {
        type: String,
        required: true
    },
    plu_code: {
        type: String,
        required: true
    },
    unit_price: {
        type: Number,
        required: true
    },
    last_synced: {
        type: Number
    },
    package_size: {
        type: String
    }
}, { timestamps: true });

masterInventorySchema.index({ storeId: 1, plu_code: 1 }, { unique: true });


const MasterInventoryModel = mongoose.model('MasterInventory', masterInventorySchema);
module.exports = MasterInventoryModel;