const { Schema, model } = require("mongoose");
const { db1 } = require("../config/db");
const bcrypt = require("bcryptjs");
const { type } = require("os");
const userSchema = new Schema(
  {
    id: {
      type: String,
      unique: true,
      default: () =>
        "USR" + Date.now() + Math.random().toString(36).substr(2, 9),
    },
    login_type: {
      type: String,
      default: "email",
      enum: ["email", "google", "facebook", "apple"],
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    company_code: {
      type: String,
      default: () => "CMP" + Date.now().toString(36).toUpperCase(),
    },
    superadmin: { type: String, enum: ["1", "0"], default: "0" },
    new_user: { type: String, enum: ["1", "0"], default: "1" },
    status: { type: String, enum: ["1", "0"], default: "1" },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },

  },
  { timestamps: true, versionKey: false }
);
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};
module.exports = db1.model("User", userSchema);
