const express = require("express");
const router = express.Router();
const verifyToken = require("../middlewares/uservalidation");
const authorizedRoles = require("../middlewares/roleMiddleware");
const storeController = require('../Controllers/storeController');


// Only Owner and Manager can create store details
router.post(
  "/create",
  verifyToken,
  authorizedRoles("Owner", "Manager"),
  storeController.createStoreDetails
);

//Get stores for each owner
router.get(
    "/:ownerId",
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    storeController.getStoreDetails
);

//To create Staff
router.post

module.exports = router;
