const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const cusotmerController = require("../Controllers/CustomerController");

//To get search Result
router.get(
    'search/:storeId',
    verifyToken,
    cusotmerController.searchCustomer
)

//To add customer
router.post(
    '/addCustomer/:storeId',
    verifyToken,
    cusotmerController.addCustomer
)

//To get customer
router.get(
    '/getCustomer/:storeId',
    verifyToken,
    cusotmerController.getCustomer
)

//To edit Customer
router.put(
    '/editCustomer/:storeId/:id',
    verifyToken,
    cusotmerController.editCustomer
)

//To delete Customer
router.delete(
    '/deleteCustomer/:storeId/:id',
    verifyToken,
    cusotmerController.deleteCustomer
)

module.exports = router;