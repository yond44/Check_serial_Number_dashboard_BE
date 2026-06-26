const config = require("./src/config");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const authRoutes = require("./src/app/auth/route");
const imeiRoutes = require("./src/app/progress/route");
const ticketRoutes = require("./src/app/tickets/route");
const clientRoutes = require("./src/app/clients/route");
const dataRoutes = require("./src/app/data/route");
const proxyRoutes = require("./src/app/proxy/route");
const { errorHandler } = require("./src/middlewares/errorHandler");
const { connectDB } = require("./src/config/db");

const app = express();

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      "http://localhost:5173",
      "https://checkserialnumber.com",
      "http://checkserialnumber.com",
    ];

    // Allow requests with no origin (like mobile apps or Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true, // Enable if you need to send cookies or authentication
  optionsSuccessStatus: 200, // Some legacy browsers (IE11, various SmartTVs) choke on 204
};

app.use(express.json(), cors(corsOptions), helmet(), morgan("dev"));
app.use("/api/auth", authRoutes);
app.use("/api/imei", imeiRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/data", dataRoutes);
app.use("/api/proxies", proxyRoutes);
app.use(errorHandler);

const PORT = config.port || 4000;
// Connect to database
connectDB();

// Start server
app.listen(PORT, () => {
  console.log(`Server running on Port:${PORT}`);
});
