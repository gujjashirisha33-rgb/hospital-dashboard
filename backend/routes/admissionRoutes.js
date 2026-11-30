const express = require("express");
const router = express.Router();
const controller = require("../controllers/admissionController");

router.get("/", controller.getAdmissions);
router.post("/", controller.createAdmission);
router.put("/:id", controller.updateAdmission);
router.patch("/:id/discharge", controller.dischargeAdmission);
router.delete("/:id", controller.deleteAdmission);

module.exports = router;
