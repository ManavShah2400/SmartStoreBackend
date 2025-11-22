const mongoose = require('mongoose');
const CustomerModel = require('../Models/Customer');

//To add customer
const addCustomer = async (req, res) => {
    try {
        const { storeId } = req.params;
        const { name, phoneNumber, driverLicense } = req.body;

        if (!storeId) res.status(400).json({ message: 'Invalid Store Id', success: false });
        if (!name || !phoneNumber) return res.status(400).json({ message: "Missing Required Fields", success: false });
        //Find user through phone number
        const existingCustomer = await CustomerModel.findOne({ phoneNumber });
        if (existingCustomer) return res.status(400).json({ message: 'Customer Already Exists', success: false });
        //Create new customer
        const createCustomer = new CustomerModel({ storeId, name, phoneNumber, driverLicense });
        await createCustomer.save();
        res.status(200).json({ message: "Customer Created Successfully", success: true, data: createCustomer });
    } catch (err) {
        console.log('Error:', err.message);
        res.status(500).json({ message: 'Internal Server Error', success: false, error: err.message });
    }
}

//To get all customer
const getCustomer = async (req, res) => {
    const { storeId } = req.params;
    try {
        if (!storeId) return res.status(400).json({ message: 'Invalid Store Id', success: false });
        //fetch customer
        const fetchCustomers = await CustomerModel.find({ storeId: new mongoose.Types.ObjectId(storeId) });
        if (!fetchCustomers) return res.status(400).json({ message: 'No record found', success: false });

        res.status(200).json({ message: "Customer Fetched Successfully", success: true, data: fetchCustomers });
    } catch (err) {
        console.log("Error:", err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

//To edit Customer
const editCustomer = async (req, res) => {
    const { id, storeId } = req.params;
    const updateData = req.body;
    try {
        if (!id) return res.status(400).json({ message: "Invalid Id", success: false });
        if (!storeId) return res.status(400).json({ message: "Invalid Store Id", success: false });
        if (!updateData.name || !updateData.phoneNumber)
            return res.status(400).json({ message: "Missing Required Fields", success: false });
        //Find and update customer
        const updatedCustomer = await CustomerModel.findByIdAndUpdate({ _id: id, storeId }, updateData);
        if (!updatedCustomer) return res.status(400).json({ message: "Customer Not Found", success: false });

        res.status(200).json({ message: "Customer Updated Successfully", success: true });
    } catch (err) {
        console.log("Error:", err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

//To delete Customer
const deleteCustomer = async (req, res) => {
    const { id, storeId } = req.params;
    try {
        if (!id) return res.status(400).json({ message: "Invlaid Id", success: false });
        if (!storeId) return res.status(400).json({ message: "Invalid Store Id", success: false });

        const deleted = await CustomerModel.findByIdAndDelete({ _id: id, storeId });
        if (!deleted) return res.status(400).json({ message: "Unable to delete Cusotmer", success: false });

        res.status(200).json({ message: "Customer Deleted Successfully", success: false });
    } catch (err) {
        console.log("Error:", err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }

}

//To search Customer
const searchCustomer = async (req, res) => {
    const { query } = req.query;
    const { storeId } = req.params;
    try {
        if (!storeId) return res.status(400).json({ message: "Invalid Store Id", success: false });
        if (!query) {
            const allCustomer = await CustomerModel.find({ storeId });
            return res.status(200).json({ message: "Empty query! Fetching all Customer", success: true, data: allCustomer });
        }
        // Case-insensitive regex search across multiple fields
        const searchRegex = new RegExp(query, 'i');
        const result = await CustomerModel.find({
            storeId: storeId,
            $or: [
                { name: searchRegex },
                { phoneNumber: searchRegex },
                { driverLicense: searchRegex }
            ]
        });

        if (result.length < 1) return res.status(404).json({ message: "No Result", success: false });

        res.status(200).json({ message: "Search result fetch Successfully", success: true, data: result });
    } catch (err) {
        console.log("Error:", err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

module.exports = {
    addCustomer,
    getCustomer,
    editCustomer,
    deleteCustomer,
    searchCustomer
}