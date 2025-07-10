const StoreDetailsModel = require("../Models/storeDetails");
const UserModel = require("../Models/User");

const createStoreDetails = async (req, res) => {
    const ownerId = req.user.ownerId;
    try {
        const {businessType, businessName, streetAddress, city, state, zipCode, country } = req.body;
        console.log(ownerId, businessName, businessType);
        if (!ownerId || !businessType || !businessName) {
            return res.status(400).json({ message: "Business Type, and Business Name are required", success: false })
        }

        //Validate if owner exist
        const owner = UserModel.findById(ownerId);
        if (!owner) return res.status(400).json({ message: "Owner not found" });

        //Save data in database
        const newStore = new StoreDetailsModel({ ownerId, businessType, businessName, streetAddress, city, state, zipCode, country });
        const savedStore = await newStore.save();
        res.status(201)
            .json({
                message: "Store details created successfully",
                store_details: savedStore,
                success: true,
                storeId: savedStore._id
            })
    } catch (err) {
        console.error("Error creating store details:", err);
        res.status(500).json({ message: "Internal server error", success: false })
    }

}

const getStoreDetails = async (req, res) => {
    const { ownerId } = req.params;

    try {
        const stores = await StoreDetailsModel.find({ ownerId }).populate('ownerId', 'email');;

        if (stores.length === 0) {
            return res.status(400).json({ message: "No stores found for this Owner" });
        }
        res.status(200).json(stores)
    } catch (err) {
        res.status(400).json({ message: "Internal Server Error", error: err.message });
    }

}


module.exports = {
    createStoreDetails,
    getStoreDetails
}