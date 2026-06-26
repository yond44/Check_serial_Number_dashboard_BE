const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");
const schema = new Schema(
  {
    company_name: String,
    company_code: String,
    status: String,
    Error_Message: String,
    timestamp: { type: Date, default: Date.now },
  },
  { versionKey: false }
);
module.exports = db1.model("Client", schema);
