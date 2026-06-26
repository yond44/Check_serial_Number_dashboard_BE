const mongoose = require("mongoose");
const config = require("../config");

const optionsConnection1 =
  config.mode === "DEV"
    ? {
        dbName: config.dbName,
      }
    : {
        user: config.dbUsername,
        pass: config.dbPassword,
        dbName: config.dbName,
        minPoolSize: 100,
        maxPoolSize: 500,
      };
console.log("Connecting to database with options:", optionsConnection1);
const mongoURL = config.mode === "DEV" ? config.mongoURL : config.mongoURL2;
console.log("MongoDB URL:", mongoURL);
// mongoose initialization
const db1 = mongoose.createConnection(mongoURL, optionsConnection1);

module.exports = {
  connectDB: () => {
    db1.on("error", (err) => {
      console.log(err);
      mongoose.connection.close();
    });
    db1.once("connected", () => {
      console.log("Database connected");
    });
  },
  db1,
};
