const express = require('express');
const router = express.Router();
const verifyToken = require("../middlewares/uservalidation");
const authorizedRoles = require("../middlewares/roleMiddleware");
const Staffcontroller = require('../Controllers/staffController');

//To create Staff
router.post(
    '/create',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    Staffcontroller.createStaff
)

//To get all staff for a store
router.get(
    '/:storeId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    Staffcontroller.getStaff
)
module.exports = router;