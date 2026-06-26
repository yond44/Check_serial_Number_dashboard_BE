const router = require("express").Router();
const { protect } = require("../../middlewares/auth");
const ctrl = require("./v1/controller");

router.patch("/:ticket_number/status", ctrl.updateStatus);
router.patch("/:ticket_number/failed-serials", ctrl.updateFailedSerials);

router.use(protect);

router.get("/ticket-numbers", ctrl.ticketNumberList); // uses req.user
router.get("/", ctrl.list);
router.get("/progress", ctrl.progress);
router.get("/all-progress", ctrl.allProgress);
router.get("/last", ctrl.last);
router.post("/", ctrl.create);
router.put("/:id", ctrl.update);
router.delete("/:id", ctrl.delete);

module.exports = router;
