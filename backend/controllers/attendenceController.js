const Attendence = require('../models/Attendence');
const User = require('../models/User')

async function markAttendence(req, res) {
    const { userId, role, markedBy } = req.body;
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const marker = req.user || (markedBy ? await User.findById(markedBy) : null);
        if (!marker) {
            return res.status(404).json({ message: "User performing action not found" });
        }

        const targetUser = await User.findById(userId);
        if (!targetUser) {
            return res.status(404).json({ message: "Target user not found" });
        }

        const targetRole = role || targetUser.role;

        // Rule: Only Admin can mark attendance for a Trainer. Trainers CANNOT mark their own or another trainer's attendance.
        if (targetRole === "trainer" || targetUser.role === "trainer") {
            if (marker.role !== "admin") {
                return res.status(403).json({
                    message: "Only admin can mark attendance for trainers. Trainers cannot mark their own attendance."
                });
            }
        }

        if (targetRole === "member") {
            if (marker.role !== "trainer" && marker.role !== "admin") {
                return res.status(403).json({
                    message: "Only trainer and admin can mark attendance for members"
                });
            }
        }

        const attendence = await Attendence.findOne({ userId, date: { $gte: today } });
        if (attendence) {
            return res.status(400).json({ message: "Attendance already marked for today" });
        }

        const markedAttendence = await Attendence.create({
            userId,
            role: targetRole,
            markedBy: marker._id,
            status: "present"
        });

        res.status(201).json({
            markedAttendence,
            message: "Attendance marked successfully"
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// updating Attendence Details
async function UpdateAttendence(req, res) {
    const { status } = req.body;
    try {
        const userId = req.params.id;
        const marker = req.user;

        let targetUser = await User.findById(userId);
        let targetUserId = userId;

        if (!targetUser) {
            const attDoc = await Attendence.findById(userId);
            if (attDoc) {
                targetUserId = attDoc.userId;
                targetUser = await User.findById(targetUserId);
            }
        }

        if (targetUser && targetUser.role === "trainer") {
            if (!marker || marker.role !== "admin") {
                return res.status(403).json({
                    message: "Only admin can modify trainer attendance. Trainers cannot modify their own attendance."
                });
            }
        }

        if (marker && marker.role === "trainer" && targetUser && targetUser._id.toString() === marker._id.toString()) {
            return res.status(403).json({
                message: "Trainers cannot modify their own attendance. Only admin can."
            });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const attendence = await Attendence.findOneAndUpdate(
            { userId: targetUserId, date: { $gte: today } },
            { status },
            { new: true }
        )
            .select('status date')
            .populate('userId', 'name role')
            .populate('markedBy', 'name role');

        if (!attendence) {
            return res.status(404).json({ message: "No attendance record found for today to update" });
        }

        res.status(200).json({ attendence, message: "Attendance updated successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

// fetch every attendance record (admin sees all, trainer sees all too —
// the frontend narrows a trainer's view down to their own assigned members)
async function getAllAttendance(req, res) {
    try {
        const records = await Attendence.find()
            .sort({ date: -1 })
            .populate('userId', 'name email role')
            .populate('markedBy', 'name role');
        res.status(200).json(records);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" });
    }
}

module.exports = { markAttendence, UpdateAttendence, getAllAttendance };
