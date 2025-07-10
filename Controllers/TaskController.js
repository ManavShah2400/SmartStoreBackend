const mongoose = require('mongoose');
const TaskModel = require('../Models/Tasks');
const pickFields = require('../Middlewares/FieldPicker');

//To create a Tasks/ To-do
const createTasks = async (req, res) => {
    try {
        const {
            storeId, title, description,
            assignedTo, assignedBy,
            dueDate, status, priority, note, isPersonal
        } = req.body;

        if (!storeId || !title) {
            return res.status(400).json({ message: "Required field is empty", success: false });
        }

        const taskData = {
            storeId,
            title,
            description,
            dueDate,
            status,
            priority,
            note,
            isPersonal
        };

        // Validate ObjectIds before adding them
        if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) {
            taskData.assignedTo = assignedTo;
        }

        if (assignedBy && mongoose.Types.ObjectId.isValid(assignedBy)) {
            taskData.assignedBy = assignedBy;
        }

        const newTask = new TaskModel(taskData);
        const savedTask = await newTask.save();

        res.status(201).json({ message: "Task created successfully", success: true, data: savedTask });

    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}


//To get all task
const getTasks = async (req, res) => {
    const { storeId } = req.params;
    try {
        if (!storeId) {
            return res.status(400).json({ message: "Store not found. Please login again", success: false });
        }
        const tasks = await TaskModel.find({ storeId })
            .populate('assignedTo', 'name role')
            .populate('assignedBy', 'name role')
            .populate('storeId', 'businessName');

        res.status(200).json({ message: "Tasks fetched", success: true, data: tasks });

    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

//To update Task
const updateTask = async (req, res) => {
    const { id } = req.params;
    const allowedFields = ['title', 'description', 'note', 'status']
    const updateData = pickFields(req.body, allowedFields);

    try {
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ message: "No valid fields to update", success: false });
        }
        const updatedTask = await TaskModel.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true
        });

        if (!updatedTask) {
            return res.status(404).json({ message: 'Task not found', success: false });
        }

        res.status(200).json({ message: 'Task updated successfully', success: true, data: updatedTask });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }

}

//To delete Task
const deleteTask = async (req, res) => {
    const { id } = req.params;

    try {
        if (!id) {
            return res.status(400).json({ message: "Particular task not found" });
        }

        const deletedTask = await TaskModel.findByIdAndDelete(id);

        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found", success: false });
        }

        res.status(200).json({ message: "Task deleted successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }

}

module.exports = {
    createTasks,
    getTasks,
    updateTask,
    deleteTask
}