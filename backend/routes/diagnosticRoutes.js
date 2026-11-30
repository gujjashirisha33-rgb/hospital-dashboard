const express = require("express");
const router = express.Router();
const controller = require("../controllers/diagnosticController");

router.get("/", controller.getDiagnostics);
router.get("/:id", controller.getDiagnosticById);
router.post("/", controller.createDiagnostic);
router.put("/:id", controller.updateDiagnostic);
router.delete("/:id", controller.deleteDiagnostic);

module.exports = router;
