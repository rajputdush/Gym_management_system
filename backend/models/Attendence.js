const mongoose  = require("mongoose");
const {Schema} = mongoose;

const AttendenceSchema = new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'user',
        required:true
    },
    markedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true
    },
    role:{
        type:String,
        enum:["member","trainer"],
        required:true
    },
    date:{
        type:Date,
        default:Date.now
    },
    status:{
        type:String,
        enum:['present','absent'],
        required:true
    }
},
{timestamps:true}
);
AttendenceSchema.index({ userId: 1, date: 1 }, { unique: true });
const attendence = mongoose.model('attendence', AttendenceSchema);
module.exports = attendence;