const express = require("express");
const router = express.Router();
const controller = require("../controllers/medicineController");

router.get("/", controller.getMedicines);
router.get("/:id", controller.getMedicineById);
router.post("/", controller.createMedicine);
router.put("/:id", controller.updateMedicine);
router.patch("/:id/stock", controller.adjustStock);
router.delete("/:id", controller.deleteMedicine);

module.exports = router;
