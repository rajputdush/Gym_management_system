require("dotenv").config();
const connectToMongo = require('./config/db');
const express = require('express');
var cors = require('cors');

connectToMongo();

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((origin) => origin.trim().replace(/\/+$/, ""))
    : null;

app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));


app.use('/',require('./routes/authRoutes'));
app.use('/',require('./routes/memberRoutes'));
app.use('/',require('./routes/trainerRoutes'));
app.use('/',require('./routes/planRoutes'));
app.use('/',require('./routes/attendenceRoutes'));
app.use('/',require('./routes/paymentRoutes'));
app.use('/',require('./routes/expenseRoutes'));
app.use('/',require('./routes/classRoutes'));
app.use('/',require('./routes/inventoryRoutes'));
app.use('/',require('./routes/operationsRoutes'));
app.use('/',require('./routes/notificationRoutes'));


app.listen(port,()=>{
    console.log(`Server Started at http://localhost:${port}`)
})