const express = require("express");
const router = express.Router();
const controller = require("../controllers/assistantController");

// NOTE: /public is mounted BEFORE the global auth wall in server.js
router.post("/public", controller.publicChat);
router.post("/chat", controller.chat); // protected by the global authRequired

module.exports = router;
