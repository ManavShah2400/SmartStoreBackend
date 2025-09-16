const express = require('express');
const router = express.Router();
const verifyToken = require("../Middlewares/uservalidation");
const authorizedRoles = require("../Middlewares/roleMiddleware");
const InventoryController = require('../Controllers/InventoryController');

//To add Inventory
router.post(
    '/add',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    InventoryController.addProduct
);

//To filter Inventory
router.get(
    '/:storeId/filter',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    InventoryController.filterInventory
)

//To search by name in Inventory
router.get(
    '/:storeId/search',
    verifyToken,
    authorizedRoles("Owner", "manager"),
    InventoryController.searchInventory
)

//To get all Inventory
router.get(
    '/store/:storeId',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    InventoryController.getInventory
);

//To edit Inventory
router.put(
    '/item/:id',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    InventoryController.editInventory
)

//To delete Inventory
router.delete(
    '/item/:id',
    verifyToken,
    authorizedRoles("Owner", "Manager"),
    InventoryController.deleteInventory
)

module.exports = router;