const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const logger = require("../utils/logger");

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password, residencyType } = req.body;

    const existingUser = await User.findByEmailWithPassword(email);
    if (existingUser) {
      const error = new Error("Email is already registered");
      error.status = 409;
      return next(error);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "resident",
      residencyType: residencyType || "owner"
    });

    const token = signToken(user);
    logger.info("Resident registered", { userId: user.id, email: user.email });

    res.status(201).json({
      message: "Account registered successfully",
      token,
      user
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmailWithPassword(email);

    if (!user || !user.isActive) {
      logger.warn("Login failed: invalid account", { email });
      const error = new Error("Invalid email or password");
      error.status = 401;
      return next(error);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      logger.warn("Login failed: wrong password", { userId: user.id });
      const error = new Error("Invalid email or password");
      error.status = 401;
      return next(error);
    }

    const token = signToken(user);
    logger.info("User logged in", { userId: user.id, role: user.role });

    const { password: _removed, ...safeUser } = user;

    res.json({
      message: "Login successful",
      token,
      user: safeUser
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      const error = new Error("User not found");
      error.status = 404;
      return next(error);
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.updateProfile(req.user.userId, { name, phone });

    res.json({
      message: "Profile updated",
      user
    });
  } catch (error) {
    next(error);
  }
};
