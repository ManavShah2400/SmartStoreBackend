const InvoiceTypeModel = require("../Models/InvoiceType");

//To create Invoice type
const addInvoiceType = async (req, res) => {
    const { storeId, name, createdBy } = req.body;
    try {
        const exists = await InvoiceTypeModel.findOne({ storeId, name });
        if (exists) return res.status(400).json({ message: "Type already exists", success: false })

        const newType = await InvoiceTypeModel.create({ storeId, name, createdBy });

        res.status(201).json({ message: "Invoice type added", success: true, data: newType });

    } catch (err) {
        console.log('Internal Server error: ', err);
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

const getAllInvoiceType = async (req, res) => {
    const { storeId } = req.params;
    try {
        if (!storeId) return res.status(404).json({ message: "Store not found", success: false });

        const typeList = await InvoiceTypeModel.find({ storeId });

        res.status(200).json({ message: "Invoice type fetched", success: true, data: typeList });

    } catch (err) {
        console.log("Internal server error: ", err);
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

//To edit Invoice type
const editInvoiceType = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    try {
        if (!updateData.storeId || !updateData.name) return res.status(400).json({
            message: "Missing required fields",
            success: false
        });

        const updatedItem = await InvoiceTypeModel.findByIdAndUpdate(id, updateData, {
            new: true, // Return the updated document
            runValidators: true // Validate before updating
        });

        //Item not found
        if (!updatedItem) return res.status(404).json({ message: "Type not found", success: false });

        res.status(200).json({ message: "Invoice type edited", success: true, data: updatedItem });

    } catch (err) {
        console.log("Internal server error: ", err);
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

//To delete InvoiceType 
const deleteInvoiceType = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) return res.status(404).json({ message: "Type not found", success: false });

        const deleteInvoiceType = await InvoiceTypeModel.findByIdAndDelete(id);

        if (!deleteInvoiceType) return res.status(404).json({ message: "Invoice Type not found", success: false });

        res.status(200).json({ message: "Invoice Type deleted", success: false });
    } catch (err) {
        console.log("Internal server error: ", err);
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

module.exports = {
    addInvoiceType,
    getAllInvoiceType,
    editInvoiceType,
    deleteInvoiceType
}