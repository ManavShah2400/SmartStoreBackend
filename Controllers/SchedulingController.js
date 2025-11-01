const mongoose = require('mongoose');
const ScheduleModel = require('../Models/schedule');

//To create a new staff schdule
const createSchdeule = async (req, res) => {
    try {
        const { storeId, staffId, shifts } = req.body;

        if (!storeId || !staffId || !shifts.length === 0 || !Array.isArray(shifts)) {
            return res.status(400).json({ message: "Missing required fields", success: false });
        }
        // Prepare bulk insert
        const shiftDocs = shifts.map((shift) => ({
            storeId,
            staffId,
            shiftDate: shift.shiftDate,
            startTime: shift.startTime,
            endTime: shift.endTime,
            notes: shift.notes || "",
        }));

        // Insert many shifts at once
        await ScheduleModel.insertMany(shiftDocs);

        res.status(201).json({ message: "Schedule created successfully", success: true, data: shiftDocs });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

//To get all Schedule
const getAllSchedule = async (req, res) => {
    const { storeId } = req.params;
    console.log(storeId);
    try {
        if (!storeId) {
            return res.status(400).json({ message: "No storeId provided", success: false });
        }

        const schedules = await ScheduleModel.find({ storeId })
            .populate('staffId', 'name role');
        // .populate('storeId', 'businessName');

        if (schedules.length === 0) {
            return res.status(404).json({ message: "No schedules found", success: false });
        }
        console.log(schedules);
        res.status(200).json({ message: "Schedules fetched", success: true, data: schedules });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
};

//To edit a shift
const editSchedule = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    try {
        if (!updateData.shiftDate || !updateData.startTime || !updateData.endTime || !id) {
            return res.status(400).json({ message: "Missing required fields", success: false });
        }
        const updatedSchedule = await ScheduleModel.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true
        })

        if (!updatedSchedule) return res.status(404).json({ message: "Schedule not found", success: false });

        res.status(200).json({ message: "Schedule Updated Successfully", success: true });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message })
    }
}

const deleteSchedule = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) return res.status(400).json({ message: "Schedule ID is missing", success: false });

        const deleted = await ScheduleModel.findByIdAndDelete(id);

        if (!deleted) return res.status(404).json({ message: "Schedule not found", success: false });

        res.status(200).json({ message: "Schedule Deleted Successfully", success: true });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

module.exports = {
    createSchdeule,
    getAllSchedule,
    editSchedule,
    deleteSchedule
}