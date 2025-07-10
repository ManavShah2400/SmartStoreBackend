const mongoose = require('mongoose');
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const InvoiceModel = require('../Models/Invoice');

const uploadInvoice = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
    }

    const filePath = req.file.path;

    try {
        // Prepare form data with file stream
        const form = new FormData();
        form.append("file", fs.createReadStream(filePath));

        // Send to Flask microservice
        const response = await axios.post("http://127.0.0.1:5001/parse", form, {
            headers: form.getHeaders(),
            timeout: 20000,
        });

        const invoiceData = {
            invoice_type: req.body.invoice_type,
            total_invoice: response.data.total_invoice,
            invoice_items: response.data.invoice_items
        };

        // Clean up uploaded file locally
        fs.unlinkSync(filePath);

        // Return result
        res.status(200).json({
            message: "Document processed successfully",
            invoice: invoiceData,
        });

    } catch (err) {
        console.error("Error processing document:", err);
        res.status(500).json({ message: "Failed to process document", error: err });
    }
}

//To save the invvoice
const saveInvoice = async (req, res) => {
    const { invoice_type, invoice_items, total_invoice } = req.body;

    if (!invoice_items || !invoice_type || !total_invoice) {
        return res.status(400).json({ message: "Missing field is required" });
    }

    try {

        const savedInvoice = await InvoiceModel.create({
            invoice_type,
            invoice_items,
            total_invoice
        });

        res.status(200).json({ message: "Invoice saved successfully", invoice: savedInvoice });

    } catch (err) {
        console.log("Internal error: ", err);
        res.status(500).json({ message: "Internal server error during saving file", error: err })
    }
}
module.exports = {
    uploadInvoice,
    saveInvoice
}