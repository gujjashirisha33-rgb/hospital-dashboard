const express = require("express");
const router = express.Router();
const controller = require("../controllers/patientController");

router.get("/", controller.getPatients);
router.get("/:id", controller.getPatientById);
router.get("/:id/summary", controller.getPatientSummary);
router.post("/", controller.createPatient);
router.put("/:id", controller.updatePatient);
router.delete("/:id", controller.deletePatient);

module.exports = router;
