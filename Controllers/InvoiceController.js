const mongoose = require('mongoose');
const InvoiceModel = require('../Models/Invoice');
const generateExpenseId = require('../utlis/expenseIdGenerator');
const { spawn } = require('child_process');
const stringSimilarity = require("string-similarity");
const {
    PYTHON_SCRIPT_PATH_GLOBAL,
    PYTHON_SCRIPT_PATH_INVOICE
} = require('../config');

const {
    connectToMongo,
    MONGO_DATABASE_NAME
} = require('../dbConnection');
const MasterInventoryModel = require('../Models/masterList');

const masterList = async (req, res) => {
    const { storeId } = req.params;
    const fileBuffer = req.file ? req.file.buffer : null;

    if (!fileBuffer) {
        return res.status(400).json({ message: "No CSV file uploaded or content buffer missing." });
    }

    const csvContent = fileBuffer.toString('utf8');

    let client;
    try {
        // --- 1. PYTHON MICROSERVICE EXECUTION ---
        const cleanItems = await new Promise((resolve, reject) => {
            const syncTimestamp = Date.now();
            const python = spawn('python3', [PYTHON_SCRIPT_PATH_GLOBAL, syncTimestamp.toString(), storeId]);

            // Send CSV content via stdin
            python.stdin.write(csvContent);
            python.stdin.end();

            let data = "";
            let error = "";

            python.stdout.on('data', (chunk) => {
                data += chunk.toString();
            });

            python.stderr.on('data', (chunk) => {
                error += chunk.toString();
            });

            python.on('close', (code) => {
                if (code !== 0) {
                    const finalError = error || data;
                    console.error(`Python process failed (Code ${code}):`, finalError.trim());
                    const errorDetail = error.includes('can\'t open file')
                        ? 'Python script not found. Check path and filename.'
                        : 'Check Python logs for details.';
                    return reject(new Error(`Data processing failed. ${errorDetail}`));
                }

                try {
                    const result = JSON.parse(data);
                    if (result.error) {
                        return reject(new Error(`Sync failed: ${result.error}`));
                    } else {
                        return resolve(result);
                    }
                } catch (e) {
                    console.error("Failed to parse Python output:", data.substring(0, 200), '...');
                    return reject(new Error(`Internal server error: Could not parse cleaned data.`));
                }
            });
        });
        const validItems = cleanItems.filter(i => i.plu_code && i.pos_item_name);
        if (validItems.length === 0) {
            return res.status(400).json({ message: "File processed successfully, but no valid items were extracted." });
        }

        // --- 2. CONNECT TO MONGODB AND SAVE ---
        client = await connectToMongo();
        const db = client.db(MONGO_DATABASE_NAME);
        const collection = db.collection(`masterinventories`);

        const bulkOps = validItems.map(item => ({
            updateOne: {
                filter: { storeId, plu_code: item.plu_code },
                update: { $set: { ...item, storeId } },
                upsert: true
            }
        }));

        const result = await collection.bulkWrite(bulkOps);

        // --- 3. RESPOND WITH SUCCESS ---
        res.status(200).json({
            message: `Inventory synchronized successfully for store ${storeId}.`,
            totalItemsProcessed: cleanItems.length,
            updates: result.modifiedCount + result.upsertedCount,
        });

    } catch (error) {
        console.error(`Error during inventory sync for store ${storeId}:`, error.message);
        res.status(500).json({ message: "Inventory synchronization failed.", details: error.message });
    } finally {
        if (client) {
            await client.close();
        }
    }
};

const uploadInvoice = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
    }

    // const filePath = req.file ? req.file.buffer : null;
    const fileBuffer = req.file.buffer; // binary content from multer (memoryStorage)
    const syncTimestamp = Date.now().toString();


    try {
        const invoiceResult = await new Promise((resolve, reject) => {
            const python = spawn("python3", [PYTHON_SCRIPT_PATH_INVOICE, syncTimestamp], {
                stdio: ["pipe", "pipe", "pipe"],
            });

            // Send binary file content to Python's stdin
            python.stdin.write(fileBuffer);
            python.stdin.end();

            let stdout = "";
            let stderr = "";

            python.stdout.on("data", (chunk) => (stdout += chunk.toString()));
            python.stderr.on("data", (chunk) => (stderr += chunk.toString()));

            python.on("close", (code) => {
                if (code !== 0) {
                    console.error("Python process failed:", stderr || stdout);
                    return reject(
                        new Error(
                            `Invoice processing failed. Code ${code}. Details: ${stderr || stdout}`
                        )
                    );
                }

                try {
                    const parsed = JSON.parse(stdout);
                    if (parsed.error) return reject(new Error(parsed.error));
                    resolve(parsed);
                } catch (err) {
                    console.error("Invalid JSON from Python:", stdout);
                    reject(new Error("Invalid JSON response from Python script."));
                }
            });
        });

        const invoiceData = {
            invoice_type: req.body.invoice_type || "default",
            invoice_items: invoiceResult.invoice_items || [],
            // total_invoice: invoiceResult.total_invoice || 0,
        };

        return res.status(200).json({
            message: "Invoice processed successfully",
            invoice: invoiceData,
        });

    } catch (err) {
        console.error("Error processing document:", err);
        res.status(500).json({ message: "Failed to process document", error: err.message });
    }
}

//Code to apply fuxxy match
const matchItems = async (req, res) => {
    try {
        const { invoiceItems, storeId } = req.body;

        if (!invoiceItems?.length || !storeId) {
            return res.status(400).json({ message: "Missing invoice items or store ID" });
        }
        // console.log("storeId from request:", storeId, typeof storeId);

        // let storeObjectId = storeId;
        // if (mongoose.isValidObjectId(storeId)) {
        //     storeObjectId = new mongoose.Types.ObjectId(storeId);
        // }

        const masterList = await MasterInventoryModel.find({ storeId: storeId });
        // console.log("masterList count:", masterList.length);

        if (!masterList.length) {
            return res.status(404).json({ message: "No master list found for this store" });
        }

        // Preprocess master list once
        const masterNames = masterList
            .map((m) => m.pos_item_name)
            .filter(Boolean)
            .map((name) => name.trim().toLowerCase());

        // Compare each invoice item
        const results = invoiceItems.map((invoiceItem) => {
            const invoiceName = invoiceItem["Item Name"]?.trim().toLowerCase() || "";

            // Exact match
            const exactMatch = masterList.find(
                (m) => m.pos_item_name.trim().toLowerCase() === invoiceName
            );

            if (exactMatch) {
                return {
                    ...invoiceItem,
                    matchedItem: exactMatch,
                    matchType: "Exact",
                    confidence: 1.0,
                };
            }

            // Fuzzy match
            const { bestMatch, bestMatchIndex } = stringSimilarity.findBestMatch(
                invoiceName,
                masterNames
            );

            if (bestMatch.rating > 0.7) {
                return {
                    ...invoiceItem,
                    matchedItem: masterList[bestMatchIndex],
                    matchType: "Fuzzy",
                    confidence: bestMatch.rating,
                };
            }

            // No match
            return {
                ...invoiceItem,
                matchedItem: null,
                matchType: "None",
                confidence: 0,
            };
        });

        res.status(200).json({
            message: "Successfully matched items",
            data: results,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Internal Server Error",
            error: err.message,
        });
    }
};

//To save the invvoice
const saveInvoice = async (req, res) => {
    const { storeId } = req.params;
    const { invoice_number, category, invoice_date, company_name, note, payment_method, total_amount, status } = req.body;
    if (!storeId) return res.status(404).json({ message: "Store not found", success: false });
    if (!invoice_number || !invoice_date || !category || !total_amount) {
        return res.status(400).json({ message: "Missing field is required", success: false });
    }

    try {
        console.log(invoice_date);
        const expense_id = await generateExpenseId();
        console.log("Expense id", expense_id);
        await InvoiceModel.create({
            expense_id,
            storeId: storeId,
            invoice_number,
            category,
            invoice_date: new Date(invoice_date),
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

//To edit the invoice 
const editInvoice = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    try {
        if (!updateData.invoice_number || !updateData.invoice_date || !updateData.total_amount) {
            return res.status(400).json({ message: "Missing required fields", success: false });
        }
        const updatedInvoice = await InvoiceModel.findByIdAndUpdate(id, updateData, {
            new: true, // Return the updated document
            runValidators: true // Validate before updating
        });

        if (!updatedInvoice) {
            return res.status(404).json({ message: "Invoice not found", success: false });
        }
        res.status(200).json({ message: "Invoice updated successfully", success: true, data: updatedInvoice });
    } catch (err) {
        console.log("Internal error:", err.message);
        res.status(500).json({ message: "Internal Server error", success: false, error: err.message });
    }
}

//To get invoice details
const getInvoice = async (req, res) => {
    const { storeId, monthYear } = req.params;
    try {
        if (!monthYear || typeof monthYear !== 'string') return res.status(400).json({
            message: 'Invalid Month Year',
            success: false
        });
        if (!storeId) return res.status(404).json({ message: "Store not found", success: false });
        const parsedDate = new Date(`${monthYear} 1`);
        if (isNaN(parsedDate)) {
            return res.status(400).json({ error: 'Invalid monthYear format' });
        }

        // Get first day of month and start of next month
        const startDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
        const endDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 1);

        const result = await InvoiceModel.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            invoice_date: {
                $gte: startDate,
                $lt: endDate,
            }
        });
        // Sum total_amount
        const totalResult = await InvoiceModel.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId), invoice_date: {
                        $gte: startDate,
                        $lt: endDate,
                    }
                }  // filter by store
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

const deleteInvoice = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) {
            return res.status(400).json({ message: "Particular invoice not found" });
        }

        const deletedInvoice = await InvoiceModel.findByIdAndDelete(id);

        if (!deletedInvoice) {
            return res.status(404).json({ message: "Invoice not found", success: false });
        }

        res.status(200).json({ message: "Invoice deleted successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}
module.exports = {
    uploadInvoice,
    saveInvoice,
    editInvoice,
    getInvoice,
    masterList,
    deleteInvoice,
    matchItems
}