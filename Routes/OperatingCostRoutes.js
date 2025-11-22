const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
const OperatingCostController = require('../Controllers/OperatingCostController');

//To add cost
router.post(
    '/add/:storeId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    OperatingCostController.addOperatingCost
)

//To get cost list
router.get(
    '/getCost/:storeId/:monthYear',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    OperatingCostController.getOperatingCost
)

//Delete Cost
router.delete(
    '/delete/:id',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    OperatingCostController.deleteOperatingCost
)

module.exports = router;