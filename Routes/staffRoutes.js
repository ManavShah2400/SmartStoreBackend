const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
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

//To create or add staff to store
router.post('/stores/:storeId/staff',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    Staffcontroller.createOrAddStaffToStore
);

//To edit staff
router.put(
    '/staffId/:staffId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    Staffcontroller.editStaff
)

//To delete staff
router.delete(
    '/staffId/:staffId',
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    Staffcontroller.deleteStaff
)
module.exports = router;