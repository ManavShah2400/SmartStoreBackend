const mongoose = require('mongoose');
const Schedule = require('../Models/schedule');
const ScheduleModel = require('../Models/schedule');

//To create a new staff schdule
const createSchdeule = async (req, res) => {
    try {
        const { storeId, staffId, shiftDate, startTime, endTime, location, note } = req.body;

        if (!storeId || !staffId) {
            return res.status(400).json({ message: "Store or Staff selection error", success: false });
        }
        const newSchdeule = new ScheduleModel({
            storeId,
            staffId,
            shiftDate,
            startTime,
            endTime,
            location,
            note
        })
        const savedSchedule = await newSchdeule.save();
        res.status(200).json({ message: "Schedule selected successfully", success: true, data: savedSchedule });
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
            .populate('staffId', 'name role')
            .populate('storeId', 'businessName');

        if (schedules.length === 0) {
            return res.status(404).json({ message: "No schedules found", success: false });
        }
        console.log(schedules);
        res.status(200).json({ message: "Schedules fetched", success: true, data: schedules });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
};

module.exports = {
    createSchdeule,
    getAllSchedule
}