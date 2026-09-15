const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {
    getAllClasses,
    createClass,
    bookClassMember,
    cancelClass,
    updateClass,
    deleteClass
} = require('../controllers/classController');

router.get('/admin/classes', protect, authorizeRoles('admin', 'trainer', 'member'), getAllClasses);
router.post('/admin/create-class', protect, authorizeRoles('admin', 'trainer'), createClass);
router.post('/admin/book-class/:classId', protect, authorizeRoles('admin', 'trainer', 'member'), bookClassMember);
router.patch('/admin/cancel-class/:classId', protect, authorizeRoles('admin', 'trainer'), cancelClass);
router.patch('/admin/update-class/:classId', protect, authorizeRoles('admin', 'trainer'), updateClass);
router.delete('/admin/delete-class/:classId', protect, authorizeRoles('admin'), deleteClass);

module.exports = router;

