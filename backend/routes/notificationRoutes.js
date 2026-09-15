const express = require("express");
const router = express.Router();
const fetchuser = require("../middlewares/authMiddleware");
const { getNotifications, markAllAsRead } = require("../controllers/notificationController");

router.get("/api/notifications", fetchuser, getNotifications);
router.patch("/api/notifications/read-all", fetchuser, markAllAsRead);

module.exports = router;
