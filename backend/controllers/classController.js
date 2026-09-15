const GymClass = require('../models/GymClass');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');

async function getAllClasses(req, res) {
    try {
        const classes = await GymClass.find()
            .sort({ scheduleTime: 1 })
            .populate({
                path: 'trainerId',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate({
                path: 'assignedTrainers',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate({
                path: 'bookedMembers',
                populate: { path: 'userId', select: 'name email' }
            });
        res.status(200).json(classes);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function createClass(req, res) {
    try {
        const { title, trainerId, assignedTrainers, scheduleTime, durationMinutes, capacity } = req.body;
        if (!title || !scheduleTime) {
            return res.status(400).json({ message: "Title and schedule time are required" });
        }
        
        let trainersList = Array.isArray(assignedTrainers) ? assignedTrainers : [];
        if (trainersList.length === 0 && trainerId) {
            trainersList.push(trainerId);
        }

        if (trainersList.length === 0 && req.user && req.user.role === 'trainer') {
            const trainerDoc = await Trainer.findOne({ userId: req.user._id });
            if (trainerDoc) {
                trainersList.push(trainerDoc._id);
            }
        }

        const createdBy = req.user ? {
            userId: req.user._id,
            name: req.user.name || (req.user.role === 'admin' ? 'Admin' : 'Trainer'),
            role: req.user.role
        } : null;

        const newClass = await GymClass.create({
            title,
            trainerId: trainersList[0] || null,
            assignedTrainers: trainersList,
            scheduleTime: new Date(scheduleTime),
            durationMinutes: Number(durationMinutes) || 60,
            capacity: Number(capacity) || 15,
            createdBy
        });
        res.status(201).json({ message: "Class scheduled successfully", class: newClass });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}



async function bookClassMember(req, res) {
    try {
        const { classId } = req.params;
        let targetMemberId = req.body.memberId;
        if (!targetMemberId && req.user && req.user.role === 'member') {
            const memberDoc = await Member.findOne({ userId: req.user._id });
            if (memberDoc) {
                if (memberDoc.status === 'frozen') {
                    return res.status(403).json({ message: "Your membership is Frozen (Paused). You cannot book classes." });
                }
                targetMemberId = memberDoc._id;
            }
        }
        if (!targetMemberId) {
            return res.status(400).json({ message: "Member profile required to book class" });
        }
        const gymClass = await GymClass.findById(classId);
        if (!gymClass) {
            return res.status(404).json({ message: "Class not found" });
        }
        if (gymClass.status === 'cancelled') {
            return res.status(400).json({ message: "This class has been cancelled" });
        }
        if (gymClass.bookedMembers.length >= gymClass.capacity) {
            return res.status(400).json({ message: "Class has reached maximum capacity" });
        }
        if (gymClass.bookedMembers.includes(targetMemberId)) {
            return res.status(400).json({ message: "Member already booked into this class" });
        }
        gymClass.bookedMembers.push(targetMemberId);
        await gymClass.save();
        res.status(200).json({ message: "Member booked successfully", class: gymClass });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}


async function cancelClass(req, res) {
    try {
        const { classId } = req.params;
        await GymClass.findByIdAndUpdate(classId, { status: 'cancelled' });
        res.status(200).json({ message: "Class cancelled successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function updateClass(req, res) {
    try {
        const { classId } = req.params;
        const { title, trainerId, assignedTrainers, scheduleTime, durationMinutes, capacity, status } = req.body;
        const gymClass = await GymClass.findById(classId);
        if (!gymClass) {
            return res.status(404).json({ message: "Class not found" });
        }

        if (title) gymClass.title = title;
        if (scheduleTime) gymClass.scheduleTime = new Date(scheduleTime);
        if (durationMinutes) gymClass.durationMinutes = Number(durationMinutes);
        if (capacity) gymClass.capacity = Number(capacity);
        if (status) gymClass.status = status;

        if (Array.isArray(assignedTrainers)) {
            gymClass.assignedTrainers = assignedTrainers;
            gymClass.trainerId = assignedTrainers[0] || null;
        } else if (trainerId !== undefined) {
            gymClass.trainerId = trainerId || null;
            if (trainerId && !gymClass.assignedTrainers.includes(trainerId)) {
                gymClass.assignedTrainers.push(trainerId);
            }
        }

        await gymClass.save();
        const updated = await GymClass.findById(classId)
            .populate({
                path: 'trainerId',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate({
                path: 'assignedTrainers',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate({
                path: 'bookedMembers',
                populate: { path: 'userId', select: 'name email' }
            });
        res.status(200).json({ message: "Class updated successfully", class: updated });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function deleteClass(req, res) {
    try {
        if (!req.user || req.user.role !== 'admin') {
            return res.status(403).json({ message: "Only admin can delete classes" });
        }
        const { classId } = req.params;
        await GymClass.findByIdAndDelete(classId);
        res.status(200).json({ message: "Class deleted successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = {
    getAllClasses,
    createClass,
    bookClassMember,
    cancelClass,
    updateClass,
    deleteClass
};

