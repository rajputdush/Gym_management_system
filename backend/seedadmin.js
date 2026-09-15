const bcrypt = require("bcryptjs");
const user = require('./models/User');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken')

dotenv.config();

const registerAdmin = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const adminExists = await user.findOne({ role: "admin" });
        if (adminExists) {
            return res.status(400).json({ message: "You are not allowed to register for admin" })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const admin = await user.create({
            name: name,
            email: email,
            password: hashedPassword,
            role: "admin"
        })

        res.json({ admin, message: "admin registered successfully" });
       
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

module.exports = registerAdmin;
