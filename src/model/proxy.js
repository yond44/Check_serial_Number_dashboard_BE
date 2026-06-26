const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");
const proxiesSchema = new Schema(
  {
    proxy_set: String,
    expire_date: { type: Date, default: Date.now },
    proxies: [String],
    proxies_count: { type: Number, default: 0 },
    date: { type: Date, default: Date.now },
    filter_date: { type: String },
  },
  { versionKey: false }
);
module.exports = db1.model("proxies", proxiesSchema);
