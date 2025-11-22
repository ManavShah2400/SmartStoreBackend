const mongoose = require('mongoose');
const OperatingCostModel = require('../Models/OperatingCost');

//To add operating cost
const addOperatingCost = async (req, res) => {
    const { storeId } = req.params;
    const { date, category, amount, notes, description, staffId } = req.body;
    try {
        if (!storeId) return res.status(404).json({ message: "Store Not Found", success: false });
        if (!category || !amount) return res.status(400).json({ message: "Missing required fields", success: false });
        await OperatingCostModel.create({
            storeId, date, category, amount, notes, description, staffId
        });
        res.status(200).json({ message: `${category} added successfully`, success: true });

    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

//To get operating cost
const getOperatingCost = async (req, res) => {
    const { storeId, monthYear } = req.params;
    try {
        if (!monthYear || typeof monthYear !== 'string') return res.status(400).json({
            message: 'Invalid Month Year', success: false
        });
        if (!storeId) return res.status(404).json({ message: "Store Not Found", success: false });
        const parsedDate = new Date(`${monthYear} 1`);
        if (isNaN(parsedDate)) {
            return res.status(400).json({ error: 'Invalid monthYear format' });
        }

        // Get first day of month and start of next month
        const startDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
        const endDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 1);
        const list = await OperatingCostModel.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            date: {
                $gte: startDate,
                $lt: endDate,
            }
        }).populate({
            path: 'staffId',
            select: 'name role',
        });
        const totalResult = await OperatingCostModel.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: {
                        $gte: startDate,
                        $lt: endDate,
                    }
                }  // filter by store
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: "$amount" }
                }
            },
            {
                $project: {
                    totalAmount: { $round: ["$totalAmount", 2] }
                }
            }
        ]);

        const totalAmount = totalResult.length > 0 ? totalResult[0].totalAmount : 0;
        res.status(200).json({ message: "Fetched Successfully", success: true, data: list, totalAmount: totalAmount });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

const deleteOperatingCost = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) {
            return res.status(400).json({ message: "Operating Cost not found" });
        }

        const deletedInvoice = await OperatingCostModel.findByIdAndDelete(id);

        if (!deletedInvoice) {
            return res.status(404).json({ message: "Operating Cost not found", success: false });
        }

        res.status(200).json({ message: "Operating Cost deleted successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}
module.exports = {
    addOperatingCost,
    getOperatingCost,
    deleteOperatingCost
}