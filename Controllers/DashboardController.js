const InventoryModel = require('../Models/Inventory');
const mongoose = require('mongoose');
const InvoiceModel = require('../Models/Invoice');
const ScheduleModel = require('../Models/schedule');
const TaskModel = require('../Models/Tasks');
const SalesModel = require('../Models/Sales');
const moment = require("moment");

const OwnerDashboard = async (req, res) => {
    try {
        const { storeId } = req.params;
        const today = new Date();
        const { days = 7 } = req.query;
        const { month } = req.query;
        const currentMonth = moment(month, "MMMM YYYY");
        const months = [];
        for (let i = 5; i >= 0; i--) {
            months.push(currentMonth.clone().subtract(i, "months"));
        }
        today.setHours(0, 0, 0, 0);
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + parseInt(days));
        endDate.setHours(23, 59, 59, 999);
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
        const purchaseData = await InvoiceModel.aggregate([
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
        //Apply sales too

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

        //for Pending Invoices
        const pendingInvoice = await InvoiceModel.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            status: "Pending"
        }).sort({ createdAt: -1 }).limit(5);

        //For future staff hours
        const futureSchedule = await ScheduleModel.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            shiftDate: { $gte: today }
        }).populate('staffId', 'name role')
            .sort({ shiftDate: 1, startTime: 1 })
            .limit(5);

        //For pending tasks
        const pendingTasks = await TaskModel.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            status: 'Pending'
        }).populate('assignedTo', 'id name role')
            .populate('assignedBy', 'id name role')
            .sort({ createdAt: -1 })
            .sort({ createdAt: 1 })
            .limit(5);

        const result = {
            inventory: lowInventory,
            invoice: pendingInvoice,
            shift: futureSchedule,
            task: pendingTasks,
            merge: mergedData
        }

        res.status(200).json({ message: `Dashboard for ${currentMonth}`, success: true, data: result });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

module.exports = {
    OwnerDashboard
}