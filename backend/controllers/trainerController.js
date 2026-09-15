const User = require('../models/User');
const bcrypt = require('bcryptjs');
const Trainer = require('../models/Trainer');
const member = require('../models/Member');
const Expense = require('../models/Expense');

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
    const { name, email, password, phone, gender, experience, specialization, assignedMembers, status, salary, salaryStatus, barcode } = req.body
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
            status: status || 'active',
            salary: Number(salary) || 35000,
            salaryStatus: salaryStatus || 'due',
            barcode
        });

        if (members.length > 0) {
            await member.updateMany(
                { _id: { $in: members } },
                { $addToSet: { assignedTrainer: trainerDoc._id } }
            );
        }

        res.status(201).json({ message: "Trainer registered successfully", trainer: trainerDoc });
    }
    catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error occurred" });
    }
}

// updating the trainer Details
async function updateTrainerDetails(req, res) {
    const { name, email, password, phone, experience, specialization, status, assignedMembers, salary, salaryStatus, barcode } = req.body || {}
    try {
        const userId = req.params.id
        const trainerUser = await User.findById(userId);
        if(!trainerUser){
            return res.status(404).json({message:"Trainer user not found"})
        }

        const updateUserData = {};
        if (name) updateUserData.name = name;
        if (email) updateUserData.email = email;
        if (password && password.trim() !== "") {
            updateUserData.password = await bcrypt.hash(password, 10);
        }

        const userUpdate = Object.keys(updateUserData).length > 0
            ? await User.findByIdAndUpdate(userId, updateUserData, { new: true })
            : trainerUser;

        const updateFields = {};
        if (phone) updateFields.phone = phone;
        if (experience !== undefined) updateFields.experience = Number(experience);
        if (status) updateFields.status = status;
        if (salary !== undefined) updateFields.salary = Number(salary);
        if (salaryStatus) updateFields.salaryStatus = salaryStatus;
        if (barcode !== undefined) updateFields.barcode = barcode;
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

        if (trainerUpdated && assignedMembers !== undefined) {
            const newMembers = trainerUpdated.assignedMembers || [];
            await member.updateMany(
                { _id: { $nin: newMembers } },
                { $pull: { assignedTrainer: trainerUpdated._id } }
            );
            if (newMembers.length > 0) {
                await member.updateMany(
                    { _id: { $in: newMembers } },
                    { $addToSet: { assignedTrainer: trainerUpdated._id } }
                );
            }
        }

        return res.status(200).json({ userUpdate, trainerUpdated, message: "Trainer Updated Successfully" })

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })
    }
}

// Disburse / Pay Trainer Salary
async function payTrainerSalary(req, res) {
    try {
        const { trainerId } = req.params;
        const { amount, notes } = req.body;

        const trainerDoc = await Trainer.findById(trainerId).populate('userId', 'name email');
        if (!trainerDoc) {
            return res.status(404).json({ message: "Trainer not found" });
        }

        const payAmount = Number(amount) || trainerDoc.salary || 35000;
        trainerDoc.salaryStatus = 'paid';
        trainerDoc.lastSalaryDate = new Date();
        await trainerDoc.save();

        // Log into Expense ledger under payroll
        const expenseDoc = await Expense.create({
            title: `Monthly Salary Payment — ${trainerDoc.userId?.name || 'Trainer'}`,
            category: 'payroll',
            amount: payAmount,
            date: new Date(),
            notes: notes || `Payroll salary disbursed for ${trainerDoc.userId?.name || 'Trainer'}`
        });

        res.status(200).json({
            message: "Trainer salary marked as paid and logged under Expenses",
            trainer: trainerDoc,
            expense: expenseDoc
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = { getAllTrainers, createTrainer, updateTrainerDetails, payTrainerSalary };

