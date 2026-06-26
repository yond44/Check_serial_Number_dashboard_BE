const express = require("express");
const router = express.Router();
const {
  upload,
  uploadMiddleware,
  getData,
  deleteAllData,
} = require("./v1/controller");
const { protect } = require("../../middlewares/auth");

router.use(protect);

// POST route for uploading Excel file
router.post("/upload", uploadMiddleware, upload);

// GET route for fetching data by ticket number with pagination
router.get("/:ticket_number", getData);

// DELETE route for deleting all data for a ticket
router.delete("/:ticket_number", deleteAllData);

module.exports = router;
