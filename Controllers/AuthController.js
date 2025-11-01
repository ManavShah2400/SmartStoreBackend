const UserModel = require("../Models/User");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const StoreModel = require('../Models/storeDetails');
const crypto = require('crypto');
const sendEmail = require('../utlis/sendEmail');


const signup = async (req, res) => {
    try {
        const { name, email, password, role, phone, storeIds } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "All fields are required", success: false });
        }

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "User Already Exists", success: false });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new UserModel({ name, email, password: hashedPassword, role, phone, storeIds });
        await newUser.save();
        const jwtToken = jwt.sign(
            { email: newUser.email, _id: newUser.id, role: newUser.role, ownerId: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        )
        res.status(201).json({
            message: "Signup Successfully",
            success: true,
            jwtToken,
            email: newUser.email,
            name: newUser.name,
            ownerId: newUser._id,
            role: newUser.role
        });
    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const errorMsg = "Auth failed email or password is wrong";

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required", success: false });
        }

        const existingUser = await UserModel.findOne({ email }).select('+password');
        if (!existingUser) {
            return res.status(404).json({ message: errorMsg, success: false });
        }

        const isPasswordEqual = await bcrypt.compare(password, existingUser.password);
        if (!isPasswordEqual) {
            return res.status(404).json({ message: "Login failed", success: false, error: errorMsg });
        }

        // Fetch stores
        const stores = await StoreModel.find({ ownerId: existingUser._id });
        const storeIds = stores.map(store => ({ id: store._id.toString(), name: store.businessName }));

        const jwtToken = jwt.sign(
            { email: existingUser.email, role: existingUser.role, ownerId: existingUser._id },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({
            message: "Login Success",
            success: true,
            jwtToken,
            email,
            name: existingUser.name,
            userId: existingUser._id,
            role: existingUser.role,
            storeIds
        });

    } catch (err) {
        console.error("Login error:", err);

        res.status(500).json({
            message: "Internal server error",
            success: false,
            error: err.message
        });
    }
};

const getUserDetails = async (req, res) => {
    const { id } = req.params;
    try {
        const UserDetails = await UserModel.findById(id);
        res.status(200).json({ message: "User fetched successfully", success: true, data: UserDetails });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Internal Server Error", success: false, error: err.message });
    }
}

//Forgot password
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: "Email and password required", success: false });
        }

        const existingUser = await UserModel.findOne({ email });
        if (!existingUser) {
            return res.status(404).json({
                message: "User not found",
                success: false,
                error: "Email does not exist"
            });
        }
        // Generate token
        const token = crypto.randomBytes(32).toString("hex");

        // Update user with token and expiry
        existingUser.resetToken = token;
        existingUser.resetTokenExpiry = Date.now() + 3600000; // 1 hour expiry
        await existingUser.save();

        // Send email
        await sendEmail(
            email,
            "Password Reset Request",
            `Reset your password by clicking here: http://localhost:3000/reset-password?token=${token}`
        );

        res.status(200).json({ message: `Email sent to ${email}`, success: true, token: token });

    } catch (err) {
        console.error("Forgot error", err);
        res.status(500).json({ message: "Internal server error", success: false, error: err });
    }
}

//To reset the password
const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ message: "Token and passsword are required", success: false });
        }
        const user = await UserModel.findOne({
            resetToken: token,
            resetTokenExpiry: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired token", success: false });
        }
        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update password and clear token fields
        user.password = hashedPassword;
        user.resetToken = undefined;
        user.resetTokenExpiry = undefined;

        await user.save();

        return res.status(200).json({ message: "Password reset successfully", success: true });

    } catch (err) {
        console.error("Reset password error: ", err);
        res.status(500).json({ message: "Internal Server error", success: false, error: err });
    }
}
module.exports = {
    signup,
    login,
    forgotPassword,
    resetPassword,
    getUserDetails
}