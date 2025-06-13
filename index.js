const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const cors = require('cors');
const authRoute = require('./Routes/AuthRouter');

require('dotenv').config();
require('./Models/db')
const PORT = process.env.PORT || 8080;


app.use(bodyParser.json());
//After the database is ready, change the following line to make server more secrure
app.use(cors());
app.use('/auth', authRoute);

app.listen(PORT, () => {
    console.log(`Server is running on ${PORT}`)
});