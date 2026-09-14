const mongoose = require('mongoose');
const {Schema} = mongoose;

const UserSchema =  new Schema({
    name:{
        type: String,
        required: true,
        trim : true
    },
    email:{
        type: String,
        required:true,
        unique: true,
        lowercase: true,
        match: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    },
    password: {
        type: String,
        required:true,
        minLength:8
    },
    role:{
        type:String,
        enum:['admin','trainer','member'],
        default: 'member'
    },
    createdAt:{ 
        type:Date,
        deafult:Date.now,
        immutable:true
    },
},
{timestamps:true}
)

const user = mongoose.model('user',UserSchema)
user.createIndexes();

module.exports = user;