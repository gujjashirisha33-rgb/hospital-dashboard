const express = require("express");
const router = express.Router();
const beds = require("../controllers/bedController");
const admissions = require("../controllers/admissionController");

// Summary / occupancy grid
router.get("/summary", beds.getSummary);

// Wards
router.post("/wards", beds.createWard);
router.put("/wards/:id", beds.updateWard);
router.delete("/wards/:id", beds.deleteWard);

// Beds
router.post("/", beds.createBed);
router.patch("/:id/status", beds.setBedStatus);
router.delete("/:id", beds.deleteBed);

module.exports = router;
