const express = require("express");
const multer = require("multer");
const InvoiceController = require('../Controllers/InvoiceController')
const fs = require("fs");
const axios = require("axios");
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");

const {
    TextractClient,
    AnalyzeDocumentCommand,
} = require("@aws-sdk/client-textract");

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// Textract Client (v3 SDK)
const textractClient = new TextractClient({
    region: "us-east-1",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

// Upload route
router.post("/upload", upload.single("file"), InvoiceController.uploadInvoice);
router.post(
    "/save/:storeId",
    verifyToken,
    InvoiceController.saveInvoice
)

//To get all invoice
router.get(
    "/getInvoice/:storeId",
    verifyToken,
    authorizedRoles('Owner', 'Manager'),
    InvoiceController.getInvoice
)

module.exports = router;