const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {getAllMembers, createMember, updateMemberDetails} = require('../controllers/memberController')

router.get('/admin/members', protect, authorizeRoles("admin", "trainer"), getAllMembers);
router.post('/admin/create-member', protect, authorizeRoles("admin"), createMember);
router.patch('/admin/memberUpdate/:id', protect, authorizeRoles("admin", "trainer"), updateMemberDetails);

module.exports = router;
