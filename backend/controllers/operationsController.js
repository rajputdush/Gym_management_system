const EquipmentLog = require('../models/EquipmentLog');
const Feedback = require('../models/Feedback');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const Attendence = require('../models/Attendence');

async function getEquipmentLogs(req, res) {
    try {
        const logs = await EquipmentLog.find().sort({ createdAt: -1 });
        res.status(200).json(logs);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function createEquipmentLog(req, res) {
    try {
        const { equipmentName, lastServicedDate, nextServicingDate, status, notes } = req.body;
        if (!equipmentName) {
            return res.status(400).json({ message: "Equipment name is required" });
        }
        const log = await EquipmentLog.create({
            equipmentName,
            lastServicedDate: lastServicedDate || new Date(),
            nextServicingDate: nextServicingDate || null,
            status: status || 'operational',
            notes
        });
        res.status(201).json({ message: "Equipment servicing log added", log });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function updateEquipmentLog(req, res) {
    try {
        const { id } = req.params;
        const { status, notes, nextServicingDate } = req.body;
        const log = await EquipmentLog.findByIdAndUpdate(
            id,
            { status, notes, nextServicingDate },
            { new: true }
        );
        res.status(200).json({ message: "Equipment status updated", log });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function getFeedbacks(req, res) {
    try {
        let filter = {};
        if (req.user && req.user.role === 'member') {
            const memberDoc = await Member.findOne({ userId: req.user._id });
            if (memberDoc) {
                filter = { memberId: memberDoc._id };
            } else {
                return res.status(200).json([]);
            }
        } else if (req.user && req.user.role === 'trainer') {
            const trainerDoc = await Trainer.findOne({ userId: req.user._id });
            if (trainerDoc) {
                const assignedMembers = await Member.find({ assignedTrainer: trainerDoc._id }).select('_id');
                const memberIds = assignedMembers.map(m => m._id);
                filter = { memberId: { $in: memberIds } };
            } else {
                return res.status(200).json([]);
            }
        }
        const feedbacks = await Feedback.find(filter)
            .sort({ createdAt: -1 })
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            });
        res.status(200).json(feedbacks);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function createFeedback(req, res) {
    try {
        if (!req.user || req.user.role !== 'member') {
            return res.status(403).json({ message: "Only members are allowed to submit feedback" });
        }
        const memberDoc = await Member.findOne({ userId: req.user._id });
        if (!memberDoc) {
            return res.status(404).json({ message: "Member profile not found" });
        }
        const { rating, category, comment } = req.body;
        if (!rating) {
            return res.status(400).json({ message: "Rating is required" });
        }
        const fb = await Feedback.create({
            memberId: memberDoc._id,
            rating: Number(rating),
            category: category || 'facility',
            comment
        });
        res.status(201).json({ message: "Feedback submitted successfully", feedback: fb });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}


async function addFeedbackNote(req, res) {
    try {
        const { id } = req.params;
        const { noteText, status } = req.body;
        const fb = await Feedback.findById(id);
        if (!fb) {
            return res.status(404).json({ message: "Feedback record not found" });
        }

        if (status) {
            fb.status = status;
        }

        if (noteText && noteText.trim()) {
            fb.notes.push({
                authorId: req.user._id,
                authorName: req.user.name || (req.user.role === 'admin' ? 'Gym Admin' : 'Staff Trainer'),
                authorRole: req.user.role,
                text: noteText.trim(),
                createdAt: new Date()
            });
        }

        await fb.save();
        const updatedFb = await Feedback.findById(id).populate({
            path: 'memberId',
            populate: { path: 'userId', select: 'name email' }
        });
        res.status(200).json({ message: "Feedback updated with staff note", feedback: updatedFb });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function getAtRiskMembers(req, res) {
    try {
        const fourteenDaysAgo = new Date();
        fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

        const recentAttendances = await Attendence.find({ date: { $gte: fourteenDaysAgo } });
        const recentUserIds = new Set(recentAttendances.map(a => a.userId.toString()));

        const allMembers = await Member.find().populate('userId', 'name email role');
        
        // Members who haven't visited in 14+ days or have expired status
        const atRisk = allMembers.filter(m => {
            const uId = m.userId?._id?.toString();
            if (!uId) return false;
            const hasRecentVisit = recentUserIds.has(uId);
            return !hasRecentVisit || m.status === 'expired';
        });

        res.status(200).json(atRisk);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = {
    getEquipmentLogs,
    createEquipmentLog,
    updateEquipmentLog,
    getFeedbacks,
    createFeedback,
    addFeedbackNote,
    getAtRiskMembers
};

