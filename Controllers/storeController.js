const StoreDetailsModel = require("../Models/storeDetails");
const UserModel = require("../Models/User");
const mongoose = require("mongoose");

const createStoreDetails = async (req, res) => {
    const ownerId = req.user.ownerId;
    try {
        const { businessType, businessName, streetAddress, city, state, zipCode, country } = req.body;
        console.log(ownerId, businessName, businessType);
        if (!ownerId || !businessType || !businessName) {
            return res.status(400).json({ message: "Business Type, and Business Name are required", success: false })
        }

        //Validate if owner exist
        const owner = UserModel.findById(ownerId);
        if (!owner) return res.status(400).json({ message: "Owner not found" });

        //Save data in database
        const newStore = new StoreDetailsModel({ ownerId, businessType, businessName, streetAddress, city, state, zipCode, country });
        const savedStore = await newStore.save();
        res.status(201)
            .json({
                message: "Store details created successfully",
                store_details: savedStore,
                success: true,
                storeId: savedStore._id
            })
    } catch (err) {
        console.error("Error creating store details:", err);
        res.status(500).json({ message: "Internal server error", success: false })
    }

}

//To update store Details
const updateStoreDetails = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid store ID", success: false });
        }
        if (!updateData.businessName || !updateData.businessType) {
            return res.status(400).json({ message: "Missing required field", success: false });
        }

        const updatedData = await StoreDetailsModel.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true
        });

        if (!updatedData) return res.status(404).json({ message: "Store not found", success: false });

        res.status(200).json({ message: "Store updated successfully", success: true, data: updatedData });
    } catch (err) {
        console.log('Internal server error', err);
        res.status(500).json({ message: "Internal Server error", success: false, error: err });
    }
}

const getStoreDetails = async (req, res) => {
    const { ownerId } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(ownerId)) {
            return res.status(400).json({ message: "Invalid owner ID", success: false });
        }
        const stores = await StoreDetailsModel.find({ ownerId }).populate('ownerId', 'email');

        if (stores.length === 0) {
            return res.status(400).json({ message: "No stores found for this Owner" });
        }
        res.status(200).json({ message: "All Stores", data: stores });
    } catch (err) {
        res.status(400).json({ message: "Internal Server Error", error: err.message });
    }

}

//To a single store
const getStoreById = async (req, res) => {
    const { id } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid store Id", success: false });
        }

        const store = await StoreDetailsModel.findById(id).populate('ownerId', 'email');

        if (!store) return res.status(404).json({ message: "Store not found", success: false });

        res.status(200).json({ message: "Store details", success: true, data: store });
    } catch (err) {
        res.status(400).json({ message: "Internal Server Error", error: err });
    }
}

module.exports = {
    createStoreDetails,
    getStoreDetails,
    updateStoreDetails,
    getStoreById
}