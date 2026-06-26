const express = require("express");
const router = express.Router();
const multer = require("multer");

const { protect } = require("../../middlewares/auth");
const { upload, list, getProxySet, deleteSet } = require("./v1/controller");

// Configure multer for file uploads
const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

router.use(protect);

// Upload proxies from txt file
router.post("/upload", uploadMiddleware.single("file"), upload);

// List all proxy sets
router.get("/sets", list);

// Get single proxy set details
router.get("/set/:proxy_set", getProxySet);

// Delete proxy set by ID
router.delete("/:proxy_set", deleteSet);

module.exports = router;
