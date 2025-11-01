const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
const SalesAndProfileController = require('../Controllers/SalesAndProfitController');

router.get(
    '/getTotal/:storeId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    SalesAndProfileController.getExpenseSummary
)

//To upload sales
router.post(
    '/upload/:storeId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    SalesAndProfileController.addSales
)

module.exports = router;