const { MongoClient } = require('mongodb');
// Ensure dotenv is loaded in index.js for process.env access
// If not, you must require('dotenv').config() here too. 
// Assuming it's loaded globally in index.js, this is fine.

// Note: MONGO_DATABASE_NAME should ideally come from a config file.
const MONGO_DATABASE_NAME = 'auth-db'; 

async function connectToMongo() {
  const client = new MongoClient(process.env.MONGO_URI);
  await client.connect();
  return client;
}

module.exports = {
  connectToMongo,
  MONGO_DATABASE_NAME
};