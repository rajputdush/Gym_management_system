const mongoose = require('mongoose');

const connectToMongo = async () => {
    const mongoURI =
        process.env.MONGO_URI ||
        process.env.MONGO_URL ||
        "mongodb://127.0.0.1:27017/GymManagementSystem";
    try {
        await mongoose.connect(mongoURI, {
            dbName: process.env.MONGO_DB_NAME || "GymManagementSystem",
        });
        console.log("Connected to MonogoDB Successfully");
    } catch (error) {
        console.log("Failed to connect to MonogoDB:", error);
    }
};

module.exports = connectToMongo;