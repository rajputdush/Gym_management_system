const Notification = require("../models/Notification");

async function getNotifications(req, res) {
  try {
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error.message);
    res.status(500).json({ message: "Server error" });
  }
}

async function markAllAsRead(req, res) {
  try {
    await Notification.updateMany({ read: false }, { $set: { read: true } });
    res.status(200).json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Error updating notifications:", error.message);
    res.status(500).json({ message: "Server error" });
  }
}

module.exports = {
  getNotifications,
  markAllAsRead,
};
