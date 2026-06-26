const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");
const dataSchema = new Schema(
  {
    ticket_number: String,
    company_code: String,
    serial: String,
    date: { type: Date, default: Date.now },
    filter_date: { type: String },
  },
  { versionKey: false }
);
module.exports = db1.model("datas", dataSchema);
