const mongoose = require('mongoose');
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const InvoiceModel = require('../Models/Invoice');
const generateExpenseId = require('../utlis/expenseIdGenerator');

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
            total_invoice: response.data.total_invoice, //Check this and delete if required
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
    const { storeId } = req.params;
    const { invoice_number, category, invoice_date, company_name, note, payment_method, total_amount, status } = req.body;
    if (!storeId) return res.status(404).json({ message: "Store not found", success: false });
    if (!invoice_number || !invoice_date || !category || !total_amount) {
        return res.status(400).json({ message: "Missing field is required", success: false });
    }

    try {
        const expense_id = await generateExpenseId();
        console.log("Expense id", expense_id);
        await InvoiceModel.create({
            expense_id,
            storeId,
            invoice_number,
            category,
            invoice_date,
            company_name,
            note,
            payment_method,
            total_amount,
            status
        });

        res.status(201).json({ message: "Invoice saved successfully", success: true });

    } catch (err) {
        console.log("Internal error: ", err);
        res.status(500).json({ message: "Internal server error during saving file", error: err, success: false })
    }
}

//To get invoice details
const getInvoice = async (req, res) => {
    const { storeId } = req.params;
    try {
        if (!storeId) return res.status(404).json({ message: "Store not found", success: false });
        const result = await InvoiceModel.find({ storeId: new mongoose.Types.ObjectId(storeId) });
        // Sum total_amount
        const totalResult = await InvoiceModel.aggregate([
            {
                $match: { storeId: new mongoose.Types.ObjectId(storeId) }  // filter by store
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: "$total_amount" }
                }
            },
            {
                $project: {
                    totalAmount: { $round: ["$totalAmount", 2] }
                }
            }
        ]);

        const totalAmount = totalResult.length > 0 ? totalResult[0].totalAmount : 0;
        res.status(200).json({
            message: "Invoices fetched successfully",
            success: true,
            data: result,
            total: totalAmount
        });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server Error", error: err.message, success: false });
    }
}
module.exports = {
    uploadInvoice,
    saveInvoice,
    getInvoice
}