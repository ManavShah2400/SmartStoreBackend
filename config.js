const path = require('path');

// Assuming config.js is in the root, relative to index.js
const ROOT_DIR = path.resolve(__dirname);

module.exports = {
    // MONGO_DATABASE_NAME: 'auth-db',
    PYTHON_SCRIPT_PATH_GLOBAL: path.join(ROOT_DIR, 'Microservices', 'inventoryparser.py'),
    PYTHON_SCRIPT_PATH_INVOICE : path.join(ROOT_DIR, 'Microservices', 'invoiceParser.py'),
    // Add other config variables here
};