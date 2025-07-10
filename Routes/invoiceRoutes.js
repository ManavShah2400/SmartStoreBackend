const express = require("express");
const multer = require("multer");
const InvoiceController = require("../Controllers/InvoiceController");
const router = express.Router();
const upload = multer({ dest: "uploads/" });
const verifyToken = require("../middlewares/uservalidation");

//To upload Invoice
router.post("/upload", upload.single("file"), verifyToken, InvoiceController.uploadInvoice);

//To save Invoice
router.post("/save_Inovice", verifyToken, InvoiceController.saveInvoice);

module.exports = router;
