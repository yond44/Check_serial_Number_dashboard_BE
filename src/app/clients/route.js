const express = require("express");
const { protect } = require("../../middlewares/auth");
const router = express.Router();
const clientController = require("./v1/controller");

router.use(protect);

router.post("/", clientController.create);
router.get("/", clientController.list);
router.get("/all", clientController.all);
router.put("/:id", clientController.update);
router.put("/status/:id", clientController.statusChange);
router.delete("/:id", clientController.delete);

module.exports = router;
