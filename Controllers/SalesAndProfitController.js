const mongoose = require('mongoose');
const OperatingCostModel = require('../Models/OperatingCost');
const InvoiceModal = require('../Models/Invoice');
const SalesModel = require('../Models/Sales');
const moment = require("moment");
const InventoryModel = require('../Models/Inventory');

const getExpenseSummary = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;
        const { storeId } = req.params;
        const { month } = req.query;
        const currentMonth = moment(month, "MMMM YYYY");
        const months = [];
        for (let i = 5; i >= 0; i--) {
            months.push(currentMonth.clone().subtract(i, "months"));
        }
        if (!storeId) return res.status(404).json({ message: "Invalid Store Id", success: false });
        if (!month || typeof month !== 'string') return res.status(400).json({
            message: 'Invalid Month Year',
            success: false
        });

        const parsedDate = new Date(`${month} 1`);
        if (isNaN(parsedDate)) {
            return res.status(400).json({ error: 'Invalid month format' });
        }

        // Get first day of month and start of next month
        const startDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
        const endDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 1);

        //Get Sales by month
        const [data, total] = await Promise.all([
            SalesModel.find({
                storeId: new mongoose.Types.ObjectId(storeId),
                from: { $gte: startDate },
                to: { $lt: endDate }
            }).sort({ from: -1 })
                .skip(skip)
                .limit(limit),

            SalesModel.countDocuments({
                storeId: new mongoose.Types.ObjectId(storeId),
                from: { $gte: startDate },
                to: { $lt: endDate }
            })
        ]);

        const totalPages = Math.ceil(total / limit);
        //Get expense total
        const totalResult = await InvoiceModal.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    invoice_date: { $gte: startDate, $lt: endDate }
                }
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: "$total_amount" }
                }
            }
        ]);

        const totalExpense = totalResult[0]?.totalAmount || 0;

        //Get total sales
        const Sales = await SalesModel.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    from: { $gte: startDate },
                    to: { $lt: endDate }
                }
            },
            {
                $group: {
                    _id: null,
                    totalSale: { $sum: "$sale" }
                }
            }
        ]);

        const totalSales = Sales[0]?.totalSale || 0;

        //Get Operating cost
        const operatingCostsResult = await OperatingCostModel.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: startDate, $lt: endDate }
                }
            },
            {
                $group: {
                    _id: "$category",
                    total: { $sum: "$amount" }
                }
            }
        ]);

        const startMonth = months[0].startOf("month").toDate(); // 1st of oldest month
        const endMonth = months[months.length - 1].endOf("month").toDate(); // end of current month

        const salesData = await SalesModel.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    from: { $gte: startMonth, $lte: endMonth }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%B %Y", date: "$from" } },
                    totalSales: { $sum: "$sale" }
                }
            }
        ]);

        const purchaseData = await InvoiceModal.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    invoice_date: { $gte: startMonth, $lte: endMonth }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%B %Y", date: "$invoice_date" } },
                    totalExpenses: { $sum: "$total_amount" }
                }
            }
        ]);
        // Merge both results by month
        const mergedData = months.map((m) => {
            const monthLabel = m.format("MMM");
            const fullMonth = m.format("MMMM YYYY");
            const sale = salesData.find((s) => s._id === fullMonth);
            const expense = purchaseData.find((e) => e._id === fullMonth);
            return {
                month: monthLabel,
                sales: sale ? sale.totalSales : 0,
                purchases: expense ? expense.totalExpenses : 0,
            };
        });

        const operatingCosts = {
            rent: 0,
            utilities: 0,
            payroll: 0,
            other: 0
        };

        operatingCostsResult.forEach(item => {
            const key = item._id.toLowerCase(); // convert to lowercase for consistent keys
            if (key === "rent" || key === "utility" || key === "payroll" || key === "other") {
                operatingCosts[key] = item.total;
            }
        });

        //Grand total
        const grandTotal =
            totalExpense +
            operatingCosts.rent +
            operatingCosts.utilities +
            operatingCosts.payroll +
            operatingCosts.other;

        const netProfit = totalSales - grandTotal;

        res.status(200).json({
            storeId,
            success: true,
            month: month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
            sales: {
                data: data,
                totalPages: totalPages,
                currentPage: page,
                total: total
            },
            totalExpense,
            netProfit,
            totalSales,
            operatingCosts,
            grandTotal,
            mergedData
        });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

//To Upload sales
const addSales = async (req, res) => {
    const { storeId } = req.params;
    try {
        const { from, to, note, sale } = req.body;
        if (!storeId) return res.status(400).json({ message: "StoreId is required", success: false });
        if (!from || !to || !sale) return res.status(400).json({ message: "Missing required fields", success: false });
        await SalesModel.create({
            storeId, from, to, note, sale
        });
        res.status(200).json({ message: "Sales report uploaded successfully", success: true });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server error", success: false, error: err.message });
    }
}

const deleteSales = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) return res.status(400).json({ message: "Invalid Id", success: false });

        const deletedSale = await SalesModel.findByIdAndDelete(id);

        if (!deletedSale) return res.status(400).json({ message: "Selected Sales Not Found", success: false });

        res.status(200).json({ message: "Selected Sale Deleted Successfully", success: true });
    } catch (err) {
        console.log('Error:', err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

module.exports = {
    getExpenseSummary,
    addSales,
    deleteSales
}