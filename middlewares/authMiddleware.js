const jwt = require('jsonwebtoken');
const user = require('../models/User');
require('dotenv').config();

const protect = async (req,res,next) =>{
    const token = req.header('auth-token');
    if(!token){
        res.status(401).json({error:"No token found"})
    }
    try {
        const decoded = jwt.verify(token,process.env.JWT_SECRET)
        req.user = await user.findById(decoded.id).select("-passsword");
        next(); 
    } catch (error) {
        res.status(401).json({error:"Please authenticate using a valid token"})   
    }
}
module.exports = protect;