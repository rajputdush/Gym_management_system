const  mongoose = require("mongoose")
const {Schema} = mongoose;

const PlanSchema = new Schema({
    name:{
        type: String,
        enum:['Basic','Pro','Premium'],
        required:true,
        trim:true
    },
    duration:{
        type: Number,
        required:true
    },   
    price:{
        type:Number,
        required:true
    },
    status:{
        type:String,
        enum:['active','inactive'],
        default:'active'
    }
})

const plan = mongoose.model('plan',PlanSchema);
module.exports = plan;