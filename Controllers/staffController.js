//To create staff profile
const StoreDetailsModel = require("../Models/storeDetails");
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const UserModel = require("../Models/User");

function generateTempPassword() {
    return crypto.randomBytes(6).toString('hex');
}

const createStaff = async (req, res) => {
    try {
        const { name, email, contactNumber, role, storeId } = req.body;
        //Validate the storeId
        const store = await StoreDetailsModel.findById(storeId );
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

                return res.status(200).json({ message: 'Staff assigned to additional store', staff });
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
                contactNumber,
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
        const staffs = await UserModel.find({ storeIds: storeId});

        if (staffs.length === 0) {
            return res.status(404).json({ message: "Staff not found! Please add one", success: true });
        }

        res.status(200).json({ message: "Staff list fetched", success: true, data: staffs });
    } catch (err) {
        res.status(500).json({ message: "Internal Server Error", success: false, error: err });
    }
}

module.exports = {
    createStaff,
    getStaff
}