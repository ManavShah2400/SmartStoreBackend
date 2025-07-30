const express = require("express");
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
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

//Get a particular store
router.get(
  '/storeId/:id',
  verifyToken,
  authorizedRoles('Owner', 'Manager'),
  storeController.getStoreById
)

//To edit store
router.put(
  '/storeId/:id',
  verifyToken,
  authorizedRoles('Owner', 'Manager'),
  storeController.updateStoreDetails
)
//To create Staff
// router.post

module.exports = router;
