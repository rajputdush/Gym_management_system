const Attendence = require('../models/Attendence');
const User = require('../models/User')

async function markAttendence(req, res) {
    const { userId, role, markedBy} = req.body;
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const attendence = await Attendence.findOne({ userId, date: { $gte: today } })

        if (attendence) {
            return res.status(400).json({ message: "Attendence already marked" });
        }
        const marker = await User.findById(markedBy);
        if (!marker) {
            return res.status(404).json({ message: "user not found" });
        }
        if (role === "member") {
            if (marker.role !== "trainer" && marker.role !== "admin") {
                return res.status(403).json({
                    message: "Only trainer and admin can mark attendance"
                });
            }
        }
        if (role === "trainer") {
            if (marker.role !== "admin") {
                return res.status(403).json({ 
                    message: "Only admin can mark attendance" 
                })
            }
        }
        const markedAttendence = await Attendence.create({
            userId,
            role,
            markedBy: marker._id,
            status: "present"
        })
        res.status(201).json({
            markedAttendence,
            message: "Attendence marked Successfully"
        })
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })
    };
}
// updating Attendence Details
async function UpdateAttendence(req, res) {
    const { status } = req.body;
    try {
        const userId = req.params.id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "can't find member with this id" })
        }
        const attendence = await Attendence.findOneAndUpdate({ userId }, { status }, { new: true }).select('status date').populate({ path: "userId", select: "name role markedBy", populate: { path: "markedBy", select: "name role" } })
        res.status(201).json({ attendence, message: "Attendence Upadated Successfully" })
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Server error" })
    }
}

module.exports = { markAttendence, UpdateAttendence };