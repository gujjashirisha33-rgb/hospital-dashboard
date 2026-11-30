const express = require("express");
const router = express.Router();
const controller = require("../controllers/prescriptionController");

router.get("/", controller.getPrescriptions);
router.get("/:id", controller.getPrescriptionById);
router.post("/", controller.createPrescription);
router.put("/:id", controller.updatePrescription);
router.patch("/:id/dispense", controller.dispensePrescription);
router.delete("/:id", controller.deletePrescription);

module.exports = router;
