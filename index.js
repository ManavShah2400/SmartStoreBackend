const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();
require('./Models/db');
const { MongoClient } = require('mongodb');
const path = require('path');
const { connectToMongo, MONGO_DATABASE_NAME } = require('./dbConnection'); 
const { PYTHON_SCRIPT_PATH_GLOBAL, PYTHON_SCRIPT_PATH_INVOICE } = require('./config');
const multer = require('multer');
const { masterList } = require('./Controllers/InvoiceController'); 
// Routes
const authRoute = require('./Routes/AuthRouter');
const storeRoute = require('./Routes/storeDetailsRoutes');
const inventoryRoute = require('./Routes/InventoryRoutes');
const staffRoute = require('./Routes/staffRoutes');
const schdeuleRoute = require('./Routes/SchedulingRoutes');
const taskRoute = require('./Routes/TaskRoutes');
const invoiceRoute = require('./Routes/invoiceRoutes');
const invoiceTypeRoute = require('./Routes/InvoiceTypeRoutes');
const operatinfCostRoutes = require('./Routes/OperatingCostRoutes');
const salesAndProfileRoutes = require('./Routes/SalesAndProfileRoutes');
const DashboardRoutes = require('./Routes/DashboardRoutes');

const PORT = process.env.PORT || 8080;

// --- MULTER CONFIGURATION ---
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/auth', authRoute);
app.use('/store', storeRoute);
app.use('/inventory', inventoryRoute);
app.use('/staff', staffRoute);
app.use('/schedule', schdeuleRoute);
app.use('/task', taskRoute);
app.use('/invoice', invoiceRoute);
app.use('/invoiceType', invoiceTypeRoute);
app.use('/operatingCost', operatinfCostRoutes);
app.use('/salesAndProfile', salesAndProfileRoutes);
app.use('/dashboard', DashboardRoutes);

// const syncRouter = express.Router();
// syncRouter.post('/sync-master-inventory/:storeId', upload.single('csvContent'), masterList);

// Mount the new sync router under the existing '/invoice' base path
// app.use('/invoice', syncRouter);
// Server Start
module.exports = {
  connectToMongo, // Re-exporting the imported function
  PYTHON_SCRIPT_PATH_GLOBAL,
  PYTHON_SCRIPT_PATH_INVOICE,
  MONGO_DATABASE_NAME
};

app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});