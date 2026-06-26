const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");

const schema = new Schema(
  {
    serial_number: String,
    type: String,
    activation_status: String,
    purchase_date: { type: String, default: "N/A" }, // NEW: Date of Purchase (dop)
    warranty_title: { type: String, default: "N/A" }, // NEW: Warranty Title
    coverage_start_date: { type: String, default: "N/A" },
    coverage_end_date: { type: String, default: "N/A" }, // NEW: Coverage End Date
    coverage_expires: { type: String, default: "N/A" }, // NEW: Days until expiration
    Status: {
      type: String,
      enum: ["Success", "Failed", "Pending", "Error"],
      default: "Pending",
    },
    company_code: String,
    ticket_number: String,
    Error_Message: String,
    timestamp: { type: String, default: Date.now },
  },
  { versionKey: false }
);

module.exports = db1.model("Imei", schema);
