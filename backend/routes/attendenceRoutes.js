const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {markAttendence,UpdateAttendence,getAllAttendance} = require('../controllers/attendenceController')


router.get('/admin/attendance',protect,authorizeRoles("admin","trainer"),getAllAttendance)
router.post('/admin/member/attendence',protect,authorizeRoles("admin","trainer"),markAttendence)
router.patch('/admin/member/attendence-update/:id',protect,authorizeRoles("admin","trainer"),UpdateAttendence)

module.exports = router
