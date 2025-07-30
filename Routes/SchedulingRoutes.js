const express = require('express');
const router = express.Router();
const verifyToken = require('../Middlewares/uservalidation');
const authorizedRoles = require("../middlewares/roleMiddleware");
const SchduleController = require('../Controllers/SchedulingController');

router.post(
    '/create-schedule',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    SchduleController.createSchdeule
)

//To get all schedules
router.get(
    '/store/:storeId',
    verifyToken,
    SchduleController.getAllSchedule

)
module.exports = router;