const { required } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    phone: String,
    password: {
        type: String,
        required: true,
        select: false
    },
    role: {
        type: String,
        required: true,
        enum: ['Owner', 'Manager', 'Employee'],
        default: 'Employee'
    },
    storeIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store'
    }],
    resetToken: String,
    resetTokenExpiry: Date

}, {
    timestamps: true,
})

const UserModel = mongoose.model('users', UserSchema);
module.exports = UserModel;