const express = require('express');
const router = express.Router();
const verifyToken = require('../Middlewares/uservalidation');
const authorizedRoles = require("../Middlewares/roleMiddleware");
const InvoiceTypeController = require("../Controllers/InvoiceTypeController");

//To add type
router.post(
    '/invoice-type',
    verifyToken,
    InvoiceTypeController.addInvoiceType
)

//To edit type
router.put(
    '/type/:id',
    verifyToken,
    InvoiceTypeController.editInvoiceType
)

//To delete type
router.delete(
    '/type/:id',
    verifyToken,
    InvoiceTypeController.deleteInvoiceType
)

//To get all type
router.get(
    '/store/:storeId',
    verifyToken,
    InvoiceTypeController.getAllInvoiceType
)

module.exports = router;