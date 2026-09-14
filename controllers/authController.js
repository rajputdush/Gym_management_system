const User = require('../models/User')
const Member = require('../models/Member')
const Payment = require('../models/Payment')
const Attendence = require('../models/Attendence')
const Trainer = require('../models/Trainer');
const bcrypt = require('bcryptjs')
const generateToken = require('../utils/generateToken')


// Login Controller
async function loginuser(req, res) {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "Invalid Creditionals" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid Creditionals" })
        }
        const token = generateToken(user);
        res.json({
            token,
            message: `${user.name} is logged in successfully`,
            user: {
                id: user._id,
                name: user.name,
                role: user.role
            }
        });
        console.log("JWT_SECRET:", process.env.JWT_SECRET);

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Server error" });
    }
}

// Deleting Controller 
async function deleteUser(req, res) {
    try {
        const userId = req.params.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const member = await Member.findOne({ userId: userId });
        if (member) {
            await Attendence.deleteMany({userId : userId})
            await Payment.deleteMany({ memberId: member._id });
            await Member.findByIdAndDelete(member._id);
        }
        await User.findByIdAndDelete(userId);
        return res.status(200).json({ user, message: "Account deleted successfully" })


    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })
    }

}

// fetch Member Details
async function getMembersDetails(req, res) {
    try {
        const userId = req.params.id;
        const userDetails = await User.findById(userId).select('name email');
        if (!userDetails) {
            return res.status(404).json({ message: "member not found" })
        }
        const member = await Member.findOne({ userId: userId }).select('phone gender planId expirydate status joinDate').populate({path:"assignedTrainer",select:"experience userId",populate:{path:"userId",select:"name email role"}});
        if (!member) {
            return res.status(404).json({ message: "member id is wrong" })
        }

        const attendence = await Attendence.findOne({userId:userId}).select('status date').populate({path:"markedBy", select:"name role"});
        const payment = await Payment.findOne({ memberId: member._id }).select('planId amount method status');

        res.status(200).json({ userDetails, member, attendence, payment });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })

    }
}

// fetch Trainer Details
async function getTrainerDetails(req, res) {
    try {
        const userId = req.params.id;
        const userDetails = await User.findById(userId).select('name email');
        if (!userDetails) {
            return res.status(404).json({ message: "Trainer not found" });
        }
        const trainer = await Trainer.findOne({ userId: userId }).select('phone gender phone status experience specialization userId').populate({path:"assignedMembers",select:"userId",populate:{path:"userId",select:"name email role"}});
        if (!trainer) {
            return res.status(404).json({ message: "Trainer id is wrong" })
        }
        const attendence = await Attendence.findOne({userId:userId}).select('status date').populate({path:"markedBy" , select:"name role"});

        res.status(200).json({ userDetails, trainer, attendence })
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })

    }
}

module.exports = { loginuser, deleteUser, getMembersDetails, getTrainerDetails }