const jwt = require("jsonwebtoken");
module.exports = (user) =>
  jwt.sign(
    {
      id: user._id,
      email: user.email,
      company_code: user.company_code,
      superadmin: user.superadmin,
    },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );
