const express = require('express');
const router = express.Router();
const verifyToken = require("../middlewares/uservalidation");
const authorizedRoles = require("../middlewares/roleMiddleware");
const TaskController = require('../Controllers/TaskController');

//To create tasks
router.post(
    '/create-task',
    verifyToken,
    TaskController.createTasks
)

//To get All Tasks
router.get(
    '/storeId/:storeId',
    verifyToken,
    TaskController.getTasks
)

//To Update a Task
router.put(
    '/taskId/:id',
    verifyToken,
    TaskController.updateTask
)

//to delete task
router.delete(
    '/taskId/:id',
    verifyToken,
    TaskController.deleteTask
)

module.exports = router;