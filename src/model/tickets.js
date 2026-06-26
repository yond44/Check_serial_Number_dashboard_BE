const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");
const ticketSchema = new Schema(
  {
    ticket_number: String,
    data_count: Number,
    company_code: String,
    status: {
      type: String,
      enum: ["Pending", "Processing", "Completed", "Cancelled"],
      default: "Pending",
    },
    failed_serials: [String],
    discount: { type: Number, default: 0 },
    price: { type: Number, default: 0.006 },
    current_dollar_price: { type: Number, default: 16000 },
    date: { type: Date, default: Date.now },
    filter_date: { type: String },
    isSerialDataDeleted: { type: Boolean, default: true },
    isCoverageDataDeleted: { type: Boolean, default: false },
  },
  { versionKey: false }
);
module.exports = db1.model("Ticket", ticketSchema);
