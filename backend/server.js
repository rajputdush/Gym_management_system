const connectToMongo = require('./config/db');
const express = require('express');
require("dotenv").config({ path: "./config/.env" });
var cors = require('cors');

connectToMongo();

const app = express();
const port = 5000;

app.use(cors());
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