const express = require("express");
const router = express.Router();
const controller = require("../controllers/scheduleController");

router.get("/", controller.getSchedules);
router.get("/slots", controller.getSlots);
router.post("/", controller.createSchedule);
router.delete("/:id", controller.deleteSchedule);

module.exports = router;
