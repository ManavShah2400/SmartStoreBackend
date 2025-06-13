const UserModel = require("../Models/User");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')

const signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required", success: false });
        }

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "User Already Exists", success: false });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new UserModel({ name, email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "Signup Successfully", success: true });
    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const errorMsg = "Auth failed email or password is wrong";
        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required", success: false });
        }

        const existingUser = await UserModel.findOne({ email });
        if (!existingUser) {
            return res.status(403).json({ message: errorMsg, success: false });
        }
        const isPasswordEqual = await bcrypt.compare(password, existingUser.password);
        if (!isPasswordEqual) {
            return res.status(403).json(
                { message: errorMsg, success: false },
            );
        }
        const jwtToken = jwt.sign(
            { email: existingUser.email, _id: existingUser.id },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        )
        res.status(200).json({ 
            message: "Login Success", 
            success: true,
            jwtToken,
            email,
            name: existingUser.name
         });
    } catch (err) {
        res.status(500).json({ message: "Internal server error", success: false });
    }
};

module.exports = {
    signup,
    login
}