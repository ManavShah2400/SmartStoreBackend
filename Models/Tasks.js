const { required, ref } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TaskSchema = new Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
    },
    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
    },
    dueDate: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Completed'],
        default: 'Pending'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    note: {
        type: String
    },
    isPersonal: {
        type: Boolean,
        default: false // true = personal to-do created by staff themselves
    },

}, {
    timestamps: true
})

const TaskModel = mongoose.model('Task', TaskSchema);
module.exports = TaskModel;