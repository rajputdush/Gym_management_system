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

        if (user.role === 'trainer') {
            const trainerDoc = await Trainer.findOne({ userId: user._id });
            if (trainerDoc && trainerDoc.status === 'inactive') {
                return res.status(403).json({ message: "Your trainer account is inactive. Please contact the administrator." });
            }
        }

        if (user.role === 'member') {
            const memberDoc = await Member.findOne({ userId: user._id });
            if (memberDoc) {
                const now = new Date();
                if (memberDoc.expiryDate) {
                    const gracePeriodEnd = new Date(new Date(memberDoc.expiryDate).getTime() + 3 * 24 * 60 * 60 * 1000);
                    if (now > gracePeriodEnd && memberDoc.status !== 'inactive') {
                        memberDoc.status = 'inactive';
                        await memberDoc.save();
                    }
                }
                if (memberDoc.status === 'inactive') {
                    return res.status(403).json({
                        message: "Your account is inactive because your membership was not renewed within 3 days. Only an Admin can reactivate your account."
                    });
                }
                if (memberDoc.status === 'cancelled') {
                    return res.status(403).json({
                        message: "Your membership account has been cancelled. Please contact gym administration."
                    });
                }
            }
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
            await Attendence.deleteMany({ userId: userId });
            await Payment.deleteMany({ memberId: member._id });
            await Trainer.updateMany({}, { $pull: { assignedMembers: member._id } });
            await Member.findByIdAndDelete(member._id);
        }

        const trainer = await Trainer.findOne({ userId: userId });
        if (trainer) {
            await Attendence.deleteMany({ userId: userId });
            await Member.updateMany({}, { $pull: { assignedTrainer: trainer._id } });
            await Trainer.findByIdAndDelete(trainer._id);
        }

        await User.findByIdAndDelete(userId);
        return res.status(200).json({ user, message: "Account deleted successfully" });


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
        const member = await Member.findOne({ userId: userId }).select('phone gender planId expirydate status joinDate expiryDate').populate('planId').populate({path:"assignedTrainer",select:"experience userId",populate:{path:"userId",select:"name email role"}});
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
        const trainer = await Trainer.findOne({ userId: userId }).select('phone gender status experience specialization userId barcode salary salaryStatus lastSalaryDate').populate({path:"assignedMembers",select:"userId",populate:{path:"userId",select:"name email role"}});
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

// fetch the logged-in user's own profile (self-service, no admin role required)
async function getMyProfile(req, res) {
    try {
        const userId = req.user._id;
        const userDetails = await User.findById(userId).select('name email role createdAt');
        if (!userDetails) {
            return res.status(404).json({ message: "User not found" });
        }

        if (userDetails.role === "member") {
            const member = await Member.findOne({ userId }).populate('planId').populate({ path: "assignedTrainer", select: "userId", populate: { path: "userId", select: "name email" } });
            const attendence = member ? await Attendence.findOne({ userId }).select('status date') : null;
            const payment = member ? await Payment.findOne({ memberId: member._id }).select('planId amount method status') : null;
            return res.status(200).json({ userDetails, member, attendence, payment });
        }

        if (userDetails.role === "trainer") {
            const trainer = await Trainer.findOne({ userId }).populate({ path: "assignedMembers", select: "userId", populate: { path: "userId", select: "name email" } });
            const attendence = trainer ? await Attendence.findOne({ userId }).select('status date') : null;
            return res.status(200).json({ userDetails, trainer, attendence });
        }

        return res.status(200).json({ userDetails });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = { loginuser, deleteUser, getMembersDetails, getTrainerDetails, getMyProfile }
