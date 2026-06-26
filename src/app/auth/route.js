const router = require("express").Router();
const {
  register,
  login,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyResetToken,
} = require("./v1/controller");
const { protect } = require("../../middlewares/auth");

router.post("/register", register);
router.post("/login", login);
// In your routes file

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/verify-reset-token/:token", verifyResetToken);

router.use(protect);
router.post("/change-password", changePassword);
module.exports = router;
