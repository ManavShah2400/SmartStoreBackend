const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
const DashboardController = require('../Controllers/DashboardController');


//Dashboard for owner
router.get(
    '/owner/:storeId',
    verifyToken,
    authorizedRoles('Owner'),
    DashboardController.OwnerDashboard
)

module.exports = router;