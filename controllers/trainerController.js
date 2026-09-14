const User = require('../models/User');
const bcrypt = require('bcryptjs');
const Trainer = require('../models/Trainer');
const member = require('../models/Member');

// Get All Trainers
async function getAllTrainers(req, res) {
    try {
        const trainers = await Trainer.find()
            .populate('userId', 'name email role createdAt')
            .populate({
                path: 'assignedMembers',
                populate: { path: 'userId', select: 'name email' }
            });
        res.status(200).json(trainers);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// Creating trainer Account
async function createTrainer(req, res) {
    const { name, email, password, phone, gender, experience, specialization, assignedMembers, status } = req.body
    try {
        const trainerExists = await User.findOne({ email })
        if (trainerExists) {
            return res.status(400).json({ message: "Email already Exists" })
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "trainer"
        })

        let members = [];
        if (assignedMembers) {
            members = Array.isArray(assignedMembers) ? assignedMembers : [assignedMembers];
        }

        let specs = [];
        if (specialization) {
            specs = Array.isArray(specialization) ? specialization : [specialization];
        }

        const trainerDoc = await Trainer.create({
            userId: user._id,
            phone,
            gender: gender || 'male',
            experience: Number(experience) || 0,
            specialization: specs,
            assignedMembers: members,
            status: status || 'active'
        })
        res.status(201).json({ message: "Trainer registered successfully", trainer: trainerDoc });
    }
    catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error occurred" });
    }
}

// updating the trainer Details
async function updateTrainerDetails(req, res) {
    const { name, email, password, phone, experience, specialization, status, assignedMembers } = req.body || {}
    try {
        const userId = req.params.id
        const trainerUser = await User.findById(userId);
        if(!trainerUser){
            return res.status(404).json({message:"Trainer user not found"})
        }

        const updateUserData = { name, email };
        if (password && password.trim() !== "") {
            updateUserData.password = await bcrypt.hash(password, 10);
        }

        const userUpdate = await User.findByIdAndUpdate(userId, updateUserData, { new: true });

        const updateFields = {};
        if (phone) updateFields.phone = phone;
        if (experience !== undefined) updateFields.experience = Number(experience);
        if (status) updateFields.status = status;
        if (specialization) {
            updateFields.specialization = Array.isArray(specialization) ? specialization : [specialization];
        }
        if (assignedMembers !== undefined) {
            updateFields.assignedMembers = Array.isArray(assignedMembers) ? assignedMembers : (assignedMembers ? [assignedMembers] : []);
        }

        const trainerUpdated = await Trainer.findOneAndUpdate({ userId: userId },
            { $set: updateFields },
            { new: true, runValidators: true }
        );

        return res.status(200).json({ userUpdate, trainerUpdated, message: "Trainer Updated Successfully" })

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })
    }
}

module.exports = { getAllTrainers, createTrainer, updateTrainerDetails };
