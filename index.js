const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();
require('./Models/db');

// Routes
const authRoute = require('./Routes/AuthRouter');
const storeRoute = require('./Routes/storeDetailsRoutes');
const inventoryRoute = require('./Routes/InventoryRoutes');
const staffRoute = require('./Routes/staffRoutes');
const schdeuleRoute = require('./Routes/SchedulingRoutes');
const taskRoute = require('./Routes/TaskRoutes');
const invoiceRoute = require('./Routes/invoiceRoutes');
const invoiceTypeRoute = require('./Routes/InvoiceTypeRoutes');

const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/auth', authRoute);
app.use('/store', storeRoute);
app.use('/inventory', inventoryRoute);
app.use('/staff', staffRoute);
app.use('/schedule',schdeuleRoute);
app.use('/task', taskRoute);
app.use('/invoice', invoiceRoute);
app.use('/invoiceType', invoiceTypeRoute);

// Server Start
app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});
