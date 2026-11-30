const express = require("express");
const router = express.Router();
const controller = require("../controllers/settingsController");
const { adminOnly } = require("../middleware/auth");

router.get("/", controller.getSettings);
router.put("/", adminOnly, controller.updateSettings);

module.exports = router;
