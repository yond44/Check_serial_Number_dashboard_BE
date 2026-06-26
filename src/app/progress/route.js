const router = require("express").Router();
const { protect } = require("../../middlewares/auth");
const { list, count, deleteAll, download } = require("./v1/controller");

router.use(protect);
router.get("/", list);
router.get("/count", count);
router.delete("/:ticket_number", deleteAll);

// Download routes with status and format filtering
router.get("/download", download); // ?status=all&format=json&ticket_number=ABC123
router.get("/download/all", (req, res) => {
  req.query.status = "all";
  download(req, res);
});
router.get("/download/active", (req, res) => {
  req.query.status = "active";
  download(req, res);
});
router.get("/download/inactive", (req, res) => {
  req.query.status = "inactive";
  download(req, res);
});

// Excel-specific download routes
router.get("/download/excel", (req, res) => {
  req.query.format = "excel";
  download(req, res);
});
router.get("/download/excel/all", (req, res) => {
  req.query.status = "all";
  req.query.format = "excel";
  download(req, res);
});
router.get("/download/excel/active", (req, res) => {
  req.query.status = "active";
  req.query.format = "excel";
  download(req, res);
});
router.get("/download/excel/inactive", (req, res) => {
  req.query.status = "inactive";
  req.query.format = "excel";
  download(req, res);
});

module.exports = router;
