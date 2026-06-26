require("dotenv").config();

module.exports = {
  host: process.env.HOST,
  port: process.env.PORT,
  jwtKey: process.env.JWT_SECRET,
  mongoURL: process.env.MONGO_URL,
  mongoURL2: process.env.MONGO_URL_2,
  dbName: process.env.DB_NAME,
  refreshKey: process.env.JWT_REFRESH_SECRET,
  mode: process.env.MODE,
  dbUsername: process.env.DB_USERNAME,
  dbPassword: process.env.DB_PASSWORD,
  dbUsername2: process.env.DB_USERNAME_2,
  dbPassword2: process.env.DB_PASSWORD_2,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_SECURE: process.env.SMTP_SECURE,
  FRONTEND_URL: process.env.FRONTEND_URL,
};
