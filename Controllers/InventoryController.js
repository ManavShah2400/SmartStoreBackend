const InventoryModel = require('../Models/Inventory');
const mongoose = require('mongoose');

const addProduct = async (req, res) => {
    try {
        const ownerId = req.user.ownerId;
        const { storeId, itemName, sku, category, price, stock, costPrice, threshold, status } = req.body;

        if (!ownerId || !storeId || !itemName || !sku || !category || !price || !stock || !costPrice || !threshold || !status) {
            console.log(ownerId, storeId, itemName, sku, category, price, stock, costPrice, status)
            return res.status(400).json({ message: "Important field is missing" });
        }
        const newItem = new InventoryModel({
            ownerId: new mongoose.Types.ObjectId(ownerId),
            storeId, itemName, sku, category, price, stock, costPrice, threshold, status
        });
        const savedItem = await newItem.save();
        res.status(201).json({ message: "Item added successfully", item: savedItem, success: true });
    } catch (err) {
        res.status(500).json({ message: 'Internal Server Error', success: false, error: err.message })
    }
}

// To get all inventory details for a particular store
const getInventory = async (req, res) => {
    const { storeId } = req.params;
    const ownerId = req.user.ownerId;

    try {
        const inventory = await InventoryModel.find({
            ownerId: new mongoose.Types.ObjectId(ownerId),
            storeId: storeId
        });

        if (inventory.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No inventory was found for this store."
            });
        }

        res.status(200).json({
            success: true,
            message: "Inventory fetched successfully.",
            data: inventory
        });
    } catch (err) {
        console.error("Error fetching inventory:", err);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: err.message
        });
    }
};

//To edit Inventory
const editInventory = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    try {
        if (!updateData.itemName || !updateData.price) {
            return res.status(400).json({ message: "Missing required fields", success: false });
        }

        const updatedItem = await InventoryModel.findByIdAndUpdate(id, updateData, {
            new: true, // Return the updated document
            runValidators: true // Validate before updating
        });

        // If item not found
        if (!updatedItem) {
            return res.status(404).json({ message: "Item not found", success: false });
        }

        res.status(200).json({ message: "Item updated successfully", success: true, data: updatedItem });
    } catch (err) {
        console.error("Edit inventory error:", err);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
};

//To delete an Item
const deleteInventory = async (req, res) => {
    const { id } = req.params;

    try {
        if (!id) {
            return res.status(400).json({ message: "Particular item not found" });
        }

        const deletedInventory = await InventoryModel.findByIdAndDelete(id);

        if (!deletedInventory) {
            return res.status(404).json({ message: "Item not found", success: false });
        }

        res.status(200).json({ message: "Item deleted successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }

};

//To Filter Inventory search
const filterInventory = async (req, res) => {
    const { storeId } = req.params;
    const { category, minStock, maxStock, status, minPrice, maxPrice } = req.query;
    try {
        // If no filters, just return all items for the store
        if (!category && !minStock && !maxStock && !status && !minPrice && !maxPrice) {
            const result = await InventoryModel.find({ storeId });
            return res.status(200).json({ message: "All inventory", success: true, data: result, length: result.length });
        }
        //Build dynamic filter object
        let filter = {};
        if (minStock || maxStock) {
            let stockFilter = {};
            if (minStock) stockFilter.$gte = Number(minStock);
            if (maxStock) stockFilter.$lte = Number(maxStock);
            if (Object.keys(stockFilter).length > 0) filter.stock = stockFilter;
        }
        if (minPrice || maxPrice) {
            let priceFilter = {};
            if (minPrice) priceFilter.$gte = Number(minPrice);
            if (maxPrice) priceFilter.$lte = Number(maxPrice);
            if (Object.keys(priceFilter).length > 0) filter.price = priceFilter;
        }
        if (category) filter.category = { $regex: category, $options: "i" };
        if (status) filter.status = { $regex: status, $options: "i" };

        const result = await InventoryModel.find({ storeId: storeId, ...filter });

        if (result.length < 1) return res.status(404).json({ message: "Item not found", success: false });

        res.status(200).json({ message: "Filtered Inventory", success: true, data: result, length: result.length });

    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

//To seach Inventory Item
const searchInventory = async (req, res) => {
    const { query } = req.query;
    const { storeId } = req.params;
    try {
        if (!query) {
            const result = await InventoryModel.find({ storeId });
            return res.status(200).json({ message: "Querry missing! Fetching all inventory", success: true, data: result });
        }

        if (!storeId) return res.status(400).json({ message: "StoreId not valid", success: false });

        // Case-insensitive regex search across multiple fields
        const searchRegex = new RegExp(query, 'i');

        const result = await InventoryModel.find({
            storeId: storeId,
            $or: [
                { itemName: searchRegex },
                { category: searchRegex },
                { sku: searchRegex },
                { status: searchRegex }
            ]
        });

        if (result.length < 1) return res.status(404).json({ message: "Item not found", success: false });

        res.status(200).json({
            message: "Search results fetched successfully",
            success: true,
            data: result
        });

    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

module.exports = {
    addProduct,
    getInventory,
    editInventory,
    deleteInventory,
    filterInventory,
    searchInventory
}