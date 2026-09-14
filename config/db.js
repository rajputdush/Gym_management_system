const mongoose = require('mongoose');
const mongoURI = "mongodb://127.0.0.1:27017/GymManagementSystem"

const connectToMongo = async () =>{
    try{
        await mongoose.connect(mongoURI);
        console.log("Connected to MonogoDB Successfully");
    }catch(error){
        console.log("Failed to connect to MonogoDB:",error)
    }
};

module.exports = connectToMongo;    