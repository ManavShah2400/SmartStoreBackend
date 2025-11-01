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
    try {
        const inventory = await InventoryModel.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            {
                $addFields: {
                    isLowStock: {
                        $and: [
                            { $ne: ["$threshold", null] },
                            { $lte: ["$stock", "$threshold"] },
                        ],
                    },
                },
            },
        ]);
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

// To get all low stock Inventory
const getLowInventory = async (req, res) => {
    const { storeId } = req.params;
    try {
        //For lowStock Inventory
        const lowInventory = await InventoryModel.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            {
                $addFields: {
                    isLowStock: {
                        $and: [
                            { $ne: ["$threshold", null] },
                            { $lte: ["$stock", "$threshold"] },
                        ],
                    },
                },
            },
            { $match: { isLowStock: true } }
        ]);
        if (lowInventory.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No inventory was found for this store."
            });
        }
        res.status(200).json({
            success: true,
            message: "Inventory fetched successfully.",
            data: lowInventory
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
    const { storeId, id } = req.params;
    const updateData = req.body;

    try {
        if (!updateData.itemName || !updateData.price) {
            return res.status(400).json({ message: "Missing required fields", success: false });
        }

        const updatedItem = await InventoryModel.findByIdAndUpdate(storeId, id, updateData, {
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

//To update Inventory in bulk
const bulkUpdateInventory = async (req, res) => {
    const { storeId } = req.params;
    const { items } = req.body;

    if (!storeId) {
        return res.status(400).json({ message: "Missing storeId", success: false });
    }
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "No items to update", success: false });
    }

    try {
        const operations = [];

        for (const raw of items) {
            const itemName = raw.itemName || raw.ItemName || raw.name;
            const suggested = raw.price || raw.SuggestedPrice || raw.suggestedPrice;
            const stock = raw.quantity ?? raw.Quantity ?? 0;

            if (!itemName || (suggested === undefined || suggested === null || suggested === "")) {
                // skip invalid ones or collect them separately
                continue;
            }

            const price = typeof suggested === "string"
                ? parseFloat(suggested.replace(/\$/g, "").trim())
                : Number(suggested);

            if (Number.isNaN(price)) continue;

            operations.push({
                updateOne: {
                    filter: { storeId, itemName },
                    update: {
                        $set: { storeId, itemName, price, stock, lastUpdated: new Date() }
                    },
                    upsert: true
                }
            });
        }

        if (operations.length === 0) {
            return res.status(400).json({ message: "No valid items to process", success: false });
        }

        const bulkResult = await InventoryModel.bulkWrite(operations, { ordered: false });
        // ordered:false lets independent operations continue if one fails

        res.status(200).json({
            success: true,
            message: "Bulk write completed",
            result: bulkResult
        });
    } catch (err) {
        console.error("BulkWrite error:", err);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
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
    const { sku, category, minStock, maxStock, status, minPrice, maxPrice } = req.query;
    try {
        // If no filters, just return all items for the store
        if (!category && !minStock && !maxStock && !status && !minPrice && !maxPrice && !sku) {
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
        if (sku) filter.sku = { $regex: sku, $options: "i" };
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
    getLowInventory,
    editInventory,
    deleteInventory,
    filterInventory,
    searchInventory,
    bulkUpdateInventory
}