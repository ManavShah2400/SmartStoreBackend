const InventoryModel = require('../Models/Inventory');
const mongoose = require('mongoose');
const MasterInventoryModel = require('../Models/masterList');
const crypto = require('crypto');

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
        const limit = parseInt(req.query.limit) || 15;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;
        if (!new mongoose.Types.ObjectId(storeId)) return res.status(400).json({ message: "Invalid Store Id", success: false });

        //Count the nummber of items
        const totalItems = await InventoryModel.countDocuments({
            storeId: new mongoose.Types.ObjectId(storeId)
        });
        if (totalItems === 0) {
            return res.status(404).json({ success: false, message: "No inventory was found for this store." });
        }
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
            { $skip: skip },
            { $limit: limit }
        ]);
        res.status(200).json({
            success: true,
            message: "Inventory fetched successfully.",
            data: inventory,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalItems / limit),
                totalItems,
                limit
            }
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
        if (!storeId) return res.status(400).json({ message: 'Invalid Store Id', success: false });
        console.log('storeid', storeId);
        console.log('id', id);
        console.log('updatedata', updateData);
        const updatedItem = await InventoryModel.findByIdAndUpdate({ _id: id, storeId }, updateData, {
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
/**
 * Helper: safe PLU generator
 */
const generatePlu = () => {
    if (typeof crypto.randomUUID === 'function') return `AUTO-${crypto.randomUUID()}`;
    // fallback
    return `AUTO-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
};

/**
 * Helper: escape regex special characters (when we must create case-insensitive regex)
 */
const escapeRegExp = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Helper: clean numeric-like values into numbers.
 */
const cleanNumber = (val, defaultValue = 0) => {
    if (val === null || val === undefined) return defaultValue;
    if (typeof val === 'number') return Number.isFinite(val) ? val : defaultValue;
    const cleaned = String(val).replace(/[^0-9.\-]+/g, ''); // remove $, commas, text
    const num = parseFloat(cleaned);
    return Number.isNaN(num) ? defaultValue : num;
};

/**
 * Build a normalized key for masterCache consistency.
 * Use trimmed lowercase name, normalized plu (string), and normalized size.
 */
const buildKey = (name = '', plu = '', size = '') =>
    `${String(name).trim().toLowerCase()}|${String(plu || '').trim().toLowerCase()}|${String(size || '').trim().toLowerCase()}`;

/**
 * Normalize raw invoice item into a consistent shape (single pass).
 */
const normalizeRawItem = (raw) => {
    const itemName =
        (raw.posItemName || raw['Item Name'] || raw.itemName || raw.ItemName || raw.name || '')
            .toString()
            .trim();

    const suggested = raw.SuggestedPrice ?? raw['SuggestedPrice'] ?? raw.price ?? raw.suggestedPrice ?? 0;
    const sellingPrice = cleanNumber(suggested, 0);

    // costPrice prefer explicit Unit Price, fallback to suggested/sellingPrice
    const costRaw = raw.unit_price ?? raw['Unit Price'] ?? raw.unitPrice ?? raw.CostPrice ?? suggested;
    const costPrice = cleanNumber(costRaw, sellingPrice);

    const stock = cleanNumber(raw.quantity ?? raw['Quantity'] ?? raw.Quantity ?? raw.qty ?? 0, 0);

    const plu_code = raw.vendorItemId || raw['Vendor Item Id'] || raw.plu_code || raw.PLU || null;
    const size = raw.size || raw['Size'] || raw.package_size || null;

    const markup = (() => {
        // Accept numeric or string like "25" or "25%"
        const mRaw = raw['Markup'] ?? raw.markup ?? raw.defaultMarkup ?? null;
        if (mRaw === null || mRaw === undefined || mRaw === '') return null;
        const m = cleanNumber(mRaw, null);
        return m === null ? null : m;
    })();

    const threshold = cleanNumber(raw.threshold ?? raw.reorderThreshold ?? raw.thresholdQty ?? 5, 5);

    return {
        original: raw,
        itemName,
        sellingPrice,
        costPrice,
        stock,
        plu_code,
        size,
        markup,
        threshold,
    };
};
//To update Inventory in bulk
const bulkUpdateInventory = async (req, res) => {
    const { storeId } = req.params;
    const { items } = req.body;

    if (!storeId) {
        return res.status(400).json({ message: 'Missing storeId', success: false });
    }
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'No items to update', success: false });
    }

    try {
        // 1) Normalize all incoming items once
        const parsedItems = items.map(normalizeRawItem).filter(it => it.itemName && it.costPrice !== undefined && it.costPrice !== null);

        if (parsedItems.length === 0) {
            return res.status(400).json({ message: 'No valid items after parsing', success: false });
        }

        // 2) Prefetch master items for this store and build a cache
        const masterItems = await MasterInventoryModel.find({ storeId }).lean();
        const masterCache = new Map(); // key -> masterItem
        const masterByPlu = new Map(); // plu -> masterItem (fast lookup by PLU)
        for (const m of masterItems) {
            const key = buildKey(m.pos_item_name || m.itemName || '', m.plu_code || '', m.package_size || '');
            masterCache.set(key, m);
            if (m.plu_code) masterByPlu.set(String(m.plu_code).trim().toLowerCase(), m);
        }

        // 3) Determine which parsed items are unmatched (need master creation)
        const newMasterItems = [];
        const unmatchedNames = [];
        // We'll also need to keep a list of matched clones (to reference _id and current defaultMarkup)
        // but we'll not modify the master's objects directly until after potential bulk updates.
        for (const it of parsedItems) {
            // matching priority: PLU (+size) -> name+size -> name
            let matched = null;
            const pluKey = it.plu_code ? String(it.plu_code).trim().toLowerCase() : null;

            if (pluKey && masterByPlu.has(pluKey)) {
                matched = masterByPlu.get(pluKey);
            } else {
                // try size-specific key then name-only key
                const keyByNameSize = buildKey(it.itemName, it.plu_code || '', it.size || '');
                matched = masterCache.get(keyByNameSize) || masterCache.get(buildKey(it.itemName, '', it.size || '')) || masterCache.get(buildKey(it.itemName, '', ''));
            }

            if (!matched) {
                // prepare new master record; note: don't save yet
                const defaultMarkup = (it.markup !== null && it.markup !== undefined) ? it.markup : 25;
                const assignedPlu = it.plu_code || generatePlu();
                const unit_price = Number(it.costPrice) * (1 + Number(defaultMarkup) / 100);

                const newMaster = {
                    storeId,
                    plu_code: assignedPlu,
                    pos_item_name: it.itemName,
                    defaultMarkup: Number(defaultMarkup),
                    category: 'Uncategorized',
                    package_size: it.size || null,
                    unit_price,
                    last_synced: Date.now(),
                    isAutoGenerated: true,
                };

                newMasterItems.push(newMaster);
                unmatchedNames.push(it.itemName);
            }
        }

        // 4) Insert new masters in batch (if any)
        let insertedMasters = [];
        if (newMasterItems.length > 0) {
            // Use ordered:false to continue on duplicate key errors
            insertedMasters = await MasterInventoryModel.insertMany(newMasterItems, { ordered: false });
            // add to cache / masterByPlu
            for (const m of insertedMasters) {
                const key = buildKey(m.pos_item_name || m.itemName || '', m.plu_code || '', m.package_size || '');
                masterCache.set(key, m);
                if (m.plu_code) masterByPlu.set(String(m.plu_code).trim().toLowerCase(), m);
            }
        }

        // 5) Prepare bulk operations:
        //    - bulk updates for existing master items where defaultMarkup changed or unit_price should be updated
        //    - inventory upserts (bulkWrite)
        const masterBulkOps = [];
        const inventoryOps = [];

        // Helper: find matched master item again (now cache includes new inserts)
        const findMasterFor = (it) => {
            const pluKey = it.plu_code ? String(it.plu_code).trim().toLowerCase() : null;
            if (pluKey && masterByPlu.has(pluKey)) return masterByPlu.get(pluKey);

            // attempt key-based lookup
            const tryKeys = [
                buildKey(it.itemName, it.plu_code || '', it.size || ''),
                buildKey(it.itemName, '', it.size || ''),
                buildKey(it.itemName, '', ''),
            ];
            for (const k of tryKeys) {
                if (masterCache.has(k)) return masterCache.get(k);
            }
            return null;
        };

        for (const it of parsedItems) {
            const matched = findMasterFor(it);

            // determine final markup: user-provided -> matched.defaultMarkup -> 25
            const finalMarkup = (it.markup !== null && it.markup !== undefined) ? it.markup : (matched?.defaultMarkup ?? 25);

            // if matched exist and user provided markup and it differs, queue master update
            if (matched && (it.markup !== null && it.markup !== undefined) && Number(matched.defaultMarkup) !== Number(it.markup)) {
                masterBulkOps.push({
                    updateOne: {
                        filter: { _id: matched._id },
                        update: {
                            $set: {
                                defaultMarkup: Number(it.markup),
                                // update unit_price based on costPrice and new markup
                                unit_price: Number(it.costPrice) * (1 + Number(it.markup) / 100),
                                last_synced: Date.now(),
                            },
                        },
                    },
                });
                // update our cache copy so subsequent items in same batch see the changed values
                matched.defaultMarkup = Number(it.markup);
                matched.unit_price = Number(it.costPrice) * (1 + Number(it.markup) / 100);
            }

            // compute SKU preference: matched.plu_code or parsed plu or generate unique "MANUAL-<timestamp+rand>"
            const sku = matched?.plu_code || it.plu_code || `MANUAL-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

            const status = it.stock === 0
                ? 'Out of Stock'
                : it.stock < (matched?.threshold ?? it.threshold ?? 5)
                    ? 'Low Stock'
                    : 'In Stock';

            const updateDoc = {
                storeId,
                itemName: it.itemName,
                sku,
                category: matched?.category || 'Uncategorized',
                costPrice: Number(it.costPrice),
                markup: Number(finalMarkup),
                price: Number(it.sellingPrice), // trust frontend selling price for display
                stock: Number(it.stock),
                threshold: Number(it.threshold),
                status,
                lastUpdated: new Date(),
                ...(matched?._id ? { masterItemId: matched._id } : {}),
            };

            // Upsert filter: prefer SKU when available (exact match); fallback to itemName case-insensitive
            const filter = sku
                ? { storeId, sku }
                : { storeId, itemName: { $regex: `^${escapeRegExp(it.itemName)}$`, $options: 'i' } };

            inventoryOps.push({
                updateOne: {
                    filter,
                    update: { $set: updateDoc },
                    upsert: true,
                },
            });
        }

        // 6) Execute master bulk updates (if any)
        let masterBulkResult = null;
        if (masterBulkOps.length > 0) {
            // ordered:false so one failure won't stop others
            masterBulkResult = await MasterInventoryModel.bulkWrite(masterBulkOps, { ordered: false });
        }

        // 7) Execute inventory bulkWrite
        if (inventoryOps.length === 0) {
            return res.status(400).json({ message: 'No valid items to process', success: false });
        }

        const bulkResult = await InventoryModel.bulkWrite(inventoryOps, { ordered: false });

        // 8) Build a friendly result summary using multiple possible BulkWrite result keys
        const updatedInventory = bulkResult.modifiedCount ?? bulkResult.nModified ?? 0;
        const insertedInventory = bulkResult.upsertedCount ?? bulkResult.nUpserted ?? 0;

        const addedToMaster = insertedMasters.length ?? (insertedMasters.length ? insertedMasters.length : 0);
        const masterUpdates = masterBulkResult ? (masterBulkResult.modifiedCount ?? masterBulkResult.nModified ?? 0) : 0;

        return res.status(200).json({
            success: true,
            message: 'Bulk inventory update completed',
            addedToMaster,
            masterUpdates,
            updatedInventory,
            insertedInventory,
            unmatchedCount: unmatchedNames.length,
            unmatchedItems: unmatchedNames,
        });
    } catch (err) {
        console.error('BulkWrite error:', err);
        // Avoid sending raw stack traces in production; here send message for debugging
        return res.status(500).json({ message: 'Internal Server Error', success: false, error: err.message });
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
        if (!storeId) return res.status(400).json({ message: "StoreId not valid", success: false });

        if (!query) {
            const result = await InventoryModel.find({ storeId });
            return res.status(200).json({ message: "Querry missing! Fetching all inventory", success: true, data: result });
        }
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