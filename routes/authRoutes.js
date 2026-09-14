const express = require('express');
const router = express.Router();
const protect  = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const {loginuser,deleteUser, getMembersDetails,getTrainerDetails} = require('../controllers/authController');
const registerAdmin = require('../seedadmin');


router.post('/register-admin',registerAdmin)
router.post('/auth/login',loginuser);
router.delete('/admin/delete-user/:userId',protect,authorizeRoles("admin"),deleteUser);
router.get('/admin/trainerInfo/:id',protect,authorizeRoles('admin'),getTrainerDetails)
router.get('/admin/memberInfo/:id',protect,authorizeRoles('admin'),getMembersDetails)

router.use(protect);

// router.post('/member-dashboard',protect,)
// router.post('/trainer-dashboard',protect,loginuser)
// router.post('/admin-dashboard',protect,loginuser)


module.exports = router;
