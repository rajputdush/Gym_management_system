const jwt = require('jsonwebtoken');
const user = require('../models/User');
const Trainer = require('../models/Trainer');
const Member = require('../models/Member');
require('dotenv').config();

const protect = async (req,res,next) =>{
    const token = req.header('auth-token');
    if(!token){
        return res.status(401).json({error:"No token found"});
    }
    try {
        const decoded = jwt.verify(token,process.env.JWT_SECRET);
        const currentUser = await user.findById(decoded.id).select("-password");
        if (!currentUser) {
            return res.status(401).json({error:"User account no longer exists"});
        }

        if (currentUser.role === 'trainer') {
            const trainerDoc = await Trainer.findOne({ userId: currentUser._id });
            if (trainerDoc && trainerDoc.status === 'inactive') {
                return res.status(403).json({ error: "Your trainer account is inactive. Access denied.", message: "Your trainer account is inactive. Access denied." });
            }
        }

        if (currentUser.role === 'member') {
            const memberDoc = await Member.findOne({ userId: currentUser._id });
            if (memberDoc) {
                const now = new Date();
                if (memberDoc.expiryDate) {
                    const gracePeriodEnd = new Date(new Date(memberDoc.expiryDate).getTime() + 3 * 24 * 60 * 60 * 1000);
                    if (now > gracePeriodEnd && memberDoc.status !== 'inactive') {
                        memberDoc.status = 'inactive';
                        await memberDoc.save();
                    }
                }
                if (memberDoc.status === 'inactive') {
                    const msg = "Your account is inactive because your membership was not renewed within 3 days. Only an Admin can reactivate your account.";
                    return res.status(403).json({ error: msg, message: msg });
                }
                if (memberDoc.status === 'cancelled') {
                    const msg = "Your membership account has been cancelled. Please contact gym administration.";
                    return res.status(403).json({ error: msg, message: msg });
                }
            }
        }

        req.user = currentUser;
        next(); 
    } catch (error) {
        return res.status(401).json({error:"Please authenticate using a valid token"});
    }
}
module.exports = protect;