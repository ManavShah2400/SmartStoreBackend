const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
const TaskController = require('../Controllers/TaskController');

//To Search tasks
router.get(
    '/:storeId/search',
    verifyToken,
    TaskController.searchTask
)

//To filter tasks
router.get(
    '/:storeId/filter',
    verifyToken,
    TaskController.filtertask
)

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