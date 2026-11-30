const express = require("express");
const router = express.Router();
const controller = require("../controllers/paymentController");

router.get("/config", controller.getConfig);
router.post("/create-order", controller.createOrder);
router.post("/verify", controller.verifyPayment);
router.post("/mock-pay", controller.mockPay);

module.exports = router;
