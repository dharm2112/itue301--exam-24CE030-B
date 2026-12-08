const express = require("express");
const authGuard = require("../middleware/authGuard");
const {
  getCurrentUser,
  login,
  register,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authGuard, getCurrentUser);

module.exports = router;
