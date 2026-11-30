const express = require("express");
const router = express.Router();
const controller = require("../controllers/authController");
const { authRequired } = require("../middleware/auth");

router.post("/login", controller.login);
router.get("/me", authRequired, controller.me);
router.get("/hospitals", authRequired, controller.getHospitals);
router.post("/switch-hospital", authRequired, controller.switchHospital);

module.exports = router;
