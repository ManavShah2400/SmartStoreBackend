//To create staff profile
const StoreDetailsModel = require("../Models/storeDetails");
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const UserModel = require("../Models/User");

function generateTempPassword() {
    return crypto.randomBytes(6).toString('hex');
}

const createStaff = async (req, res) => {
    try {
        const { name, email, phone, role, storeId } = req.body;
        //Validate the storeId
        const store = await StoreDetailsModel.findById(storeId);
        if (!store) {
            return res.status(404).json({ message: "Store not found", success: false });
        }

        //Check if staff exists already
        let staff = await UserModel.findOne({ email });

        if (staff) {
            // Check if storeId already assigned
            if (!staff.storeIds.includes(storeId)) {
                staff.storeIds.push(storeId);
                // Optional: Update role/name/password if needed
                staff.role = role;
                staff.name = name;
                // staff.password = password; // ideally hashed if updating
                await staff.save();

                return res.status(201).json({ message: 'Staff assigned to store', staff });
            } else {
                return res.status(400).json({ message: 'Staff already assigned to this store' });
            }
        } else {
            const tempPassword = generateTempPassword();

            // Hash the password
            const hashedPassword = await bcrypt.hash(tempPassword, 10);
            staff = new UserModel({
                name,
                email,
                phone,
                role,
                storeIds: [storeId],
                password: hashedPassword
            });
            await staff.save();

            res.status(201).json({
                message: 'Staff created with temporary password',
                staffId: staff._id,
                tempPassword: tempPassword,
                success: true
            });
        }
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

//To get all staff by store
const getStaff = async (req, res) => {
    const { storeId } = req.params;
    try {
        const staffs = await UserModel.find({ storeIds: storeId });

        if (staffs.length === 0) {
            return res.status(404).json({ message: "Staff not found! Please add one", success: true });
        }

        res.status(200).json({ message: "Staff list fetched", success: true, data: staffs });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

//To create or add staff
const createOrAddStaffToStore = async (req, res) => {
    const { storeId } = req.params;
    const { name, email, phone, role } = req.body;
    try {
        //valid Ids
        if (!mongoose.Types.ObjectId.isValid(storeId)) {
            return res.status(400).json({ message: "Invalid Store Id", success: false });
        }

        //Valid require fields
        if (!name || !email || !role) {
            return res.status(400).json({ message: "Missing fields are required", success: false });
        }

        //check if store exists
        const store = await StoreDetailsModel.findById(storeId);
        if (!store) {
            return res.status(404).json({ message: "Store not found", success: false });
        }

        //check if staff exists
        let staff = await UserModel.findOne({ email });
        if (staff) {
            if (!staff.storeIds.includes(storeId)) {
                staff.storeIds.push(storeId);

                staff.name = name;
                staff.phone = phone;
                staff.role = role;
                await staff.save();
            }
        } else {
            //Generate temp password
            const tempPassword = generateTempPassword();
            const hashedPassword = await bcrypt.hash(tempPassword, 10);

            // Create new staff profile
            staff = new UserModel({
                name,
                email,
                phone,
                role,
                storeIds: [storeId],
                password: hashedPassword
            });
            await staff.save();
        }
        // Add staff to store's staff array
        if (!store.staff.includes(staff._id)) {
            store.staff.push(staff._id);
            await store.save();
        }

        res.status(201).json({
            message: 'Staff added/created and assigned to store successfully',
            staffId: staff._id,
            ...(staff.isNew && { tempPassword: tempPassword }),  // optionally send temp password if newly created
            success: true
        });
    } catch (err) {
        console.log("Error: ", err);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

const editStaff = async (req, res) => {
    const { staffId } = req.params;
    const updateData = req.body;
    try {
        if (!updateData.name || !updateData.role) {
            return res.status(400).json({ message: "Missing fields are required", success: false });
        }
        //Update Staff
        const updatedStaff = await UserModel.findByIdAndUpdate(staffId, updateData, {
            new: true,
            runValidators: true,
        });
        //If staff is not found
        if (!updatedStaff) res.status(404).json({ message: "Staff not found", success: false });

        res.status(200).json({ message: "Staff upated successfully", success: true, data: updatedStaff });

    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

//To detelte staff
const deleteStaff = async (req, res) => {
    const { staffId } = req.params;
    try {
        if (!mongoose.Types.ObjectId.isValid(staffId) || !staffId) {
            return res.status(400).json({ message: "Invalid Staff Id", success: false });
        }
        const deleteStaff = await UserModel.findByIdAndDelete(staffId);

        if (!deleteStaff) return res.status(404).json({ message: "Staff not found", success: false });

        res.status(200).json({ message: "Staff deleted successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

module.exports = {
    createStaff,
    getStaff,
    createOrAddStaffToStore,
    editStaff,
    deleteStaff
}