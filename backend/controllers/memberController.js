const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Member = require('../models/Member')
const Plan = require('../models/Plan');
const Trainer = require('../models/Trainer')

// Get All Members
async function getAllMembers(req, res) {
    try {
        const members = await Member.find()
            .populate('userId', 'name email role createdAt')
            .populate({
                path: 'assignedTrainer',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate('planId');

        const now = new Date();
        for (let m of members) {
            if (m.expiryDate) {
                const gracePeriodEnd = new Date(new Date(m.expiryDate).getTime() + 3 * 24 * 60 * 60 * 1000);
                if (now > gracePeriodEnd && m.status !== 'inactive') {
                    m.status = 'inactive';
                    await m.save();
                }
            }
        }

        res.status(200).json(members);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Creating Member Account
async function createMember(req, res) {
    const { name, email, password, phone, planId, gender, assignedTrainer } = req.body

    let user;
    try {
        const memberExists = await User.findOne({ email })
        if (memberExists) {
            return res.status(400).json({ message: "Email already Exists" })
        }

        const plan = await Plan.findById(planId);
        if (!plan) {
            return res.status(404).json({ message: "Plan not found" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "member"
        })

        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + (plan.duration || 30));

        let trainers = [];
        if (assignedTrainer) {
            trainers = Array.isArray(assignedTrainer) ? assignedTrainer : [assignedTrainer];
        }

        const memberDoc = await Member.create({
            userId: user._id,
            phone,
            planId: plan._id,
            gender,
            assignedTrainer: trainers,
            expiryDate
        });

        if (trainers.length > 0) {
            await Trainer.updateMany(
                { _id: { $in: trainers } },
                { $addToSet: { assignedMembers: memberDoc._id } }
            );
        }

        res.status(201).json({ message: "Member registered successfully", member: memberDoc });
    }
    catch (error) {
        if (user) {
            await User.findByIdAndDelete(user._id)
        }
        console.error(error.message);
        res.status(500).json({ message: "Server error occurred" });
    }

}
// Updating the Member Details
async function updateMemberDetails(req, res) {
    const { name, email, password, phone, planId, status, assignedTrainer } = req.body || {};
    try {
        const userId = req.params.id;
        const memberUser = await User.findById(userId);
        if(!memberUser){
            return res.status(404).json({message:"Member user not found"});
        }
        
        const updateUserData = { name, email };
        if (password && password.trim() !== "") {
            updateUserData.password = await bcrypt.hash(password, 10);
        }

        const userUpdated = await User.findByIdAndUpdate(userId, updateUserData, { new: true });

        const updateFields = {};
        if (phone) updateFields.phone = phone;
        if (planId) updateFields.planId = planId;
        if (status) updateFields.status = status;
        if (assignedTrainer !== undefined) {
            updateFields.assignedTrainer = Array.isArray(assignedTrainer) ? assignedTrainer : (assignedTrainer ? [assignedTrainer] : []);
        }

        const memberDetailsUpdated = await Member.findOneAndUpdate({ userId: userId }, {
            $set: updateFields
        }, { new: true, runValidators: true });

        if (memberDetailsUpdated && assignedTrainer !== undefined) {
            const newTrainers = memberDetailsUpdated.assignedTrainer || [];
            await Trainer.updateMany(
                { _id: { $nin: newTrainers } },
                { $pull: { assignedMembers: memberDetailsUpdated._id } }
            );
            if (newTrainers.length > 0) {
                await Trainer.updateMany(
                    { _id: { $in: newTrainers } },
                    { $addToSet: { assignedMembers: memberDetailsUpdated._id } }
                );
            }
        }

        return res.status(200).json({ userUpdated, memberDetailsUpdated, message: "Member Updated Successfully" })

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }

}
module.exports = { getAllMembers, createMember, updateMemberDetails };