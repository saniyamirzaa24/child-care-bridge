
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Therapist from "../models/Therapist.js";

// ======================================================
// HELPER: CREATE AUTH TOKEN
// ======================================================

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "24h",
    }
  );
};

// ======================================================
// HELPER: FORMAT USER RESPONSE
// ======================================================

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  language: user.language,
  specialization: user.specialization,
  verificationStatus: user.verificationStatus,
  isActive: user.isActive,
});

// ======================================================
// REGISTER USER
// POST /api/auth/register
// ======================================================

// ======================================================
// REGISTER USER
// POST /api/auth/register
// Creates a linked Doctor profile for doctor accounts.
// ======================================================

export const registerUser = async (req, res) => {
  let createdUser = null;

  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      language,
      specialization,
      verificationDocument,
    } = req.body;

    // REQUIRED FIELDS
    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, phone and role are required.",
      });
    }

    // ADMIN REGISTRATION IS NOT PUBLIC
    const allowedRoles = ["parent", "therapist", "doctor"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration role.",
      });
    }

    // VALIDATE NAME
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your name.",
      });
    }

    // VALIDATE EMAIL
    if (typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // VALIDATE PASSWORD
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    // VALIDATE PHONE
    const normalizedPhone = String(phone).trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit phone number.",
      });
    }

    // CHECK EXISTING ACCOUNT
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // PROFESSIONAL VALIDATION
    if (role === "doctor" || role === "therapist") {
      if (
        typeof specialization !== "string" ||
        !specialization.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Specialization is required for therapists and doctors.",
        });
      }
    }

    // HASH PASSWORD
    const hashedPassword = await bcrypt.hash(password, 10);

    // PROFESSIONALS MUST WAIT FOR ADMIN APPROVAL
    const verificationStatus =
      role === "doctor" || role === "therapist"
        ? "pending"
        : "verified";

    // CREATE USER ACCOUNT
    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: normalizedPhone,
      role,

      language: ["en", "hi", "gu"].includes(language)
        ? language
        : "en",

      specialization:
        typeof specialization === "string"
          ? specialization.trim()
          : "",

      verificationDocument:
        typeof verificationDocument === "string"
          ? verificationDocument.trim()
          : "",

      verificationStatus,
      isActive: true,
    });

    // IMPORTANT:
    // Create a linked Doctor or Therapist document.
    // profile.user must equal users._id.
    if (role === "doctor" || role === "therapist") {
      try {
        const ProfileModel = role === "doctor" ? Doctor : Therapist;
        const defaultSpecialization =
          role === "doctor" ? "General Physician" : "Child Development & Therapy";

        await ProfileModel.create({
          user: createdUser._id,
          name: createdUser.name,
          email: createdUser.email,
          phone: createdUser.phone,
          specialization: createdUser.specialization || defaultSpecialization,
          isApproved: false,
          isActive: true,
        });
      } catch (profileError) {
        // Avoid leaving an account without its required profile.
        await User.deleteOne({ _id: createdUser._id });
        createdUser = null;

        throw profileError;
      }
    }

    // CREATE TOKEN ONLY AFTER REQUIRED DOCTOR PROFILE EXISTS
    const token = createToken(createdUser);

    return res.status(201).json({
      success: true,
      message:
        role === "doctor" || role === "therapist"
          ? "Registration successful. Your account is awaiting admin verification."
          : "Registration successful.",

      token,
      user: formatUser(createdUser),
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error during registration.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

// ======================================================
// CHECK EMAIL AVAILABILITY
// GET /api/auth/check-email?email=...
// ======================================================

export const checkEmail = async (req, res) => {
  try {
    const { email } = req.query;

    if (
      !email ||
      typeof email !== "string"
    ) {
      return res.status(400).json({
        available: false,
        message: "Email is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(200).json({
        available: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(200).json({
      available: true,
      message: "Email is available.",
    });
  } catch (error) {
    console.error("CHECK EMAIL ERROR:", error);

    return res.status(500).json({
      available: false,
      message: "Server error while checking email.",
    });
  }
};

// ======================================================
// LOGIN USER
// POST /api/auth/login
// ======================================================

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // REQUIRED FIELDS
    if (
      !email ||
      typeof email !== "string" ||
      !password ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // FIND USER
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // CHECK PASSWORD
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // CHECK ACCOUNT STATUS
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    // UPDATE LAST LOGIN
    user.lastLogin = new Date();
    await user.save();

    // CREATE TOKEN
    const token = createToken(user);

    // LOGIN IS ALLOWED FOR PENDING PROFESSIONALS SO THEY
    // CAN CHECK THEIR STATUS. THEIR PROTECTED FEATURES
    // MUST BE RESTRICTED BY AUTHORIZATION MIDDLEWARE.
    return res.status(200).json({
      success: true,
      message:
        user.role === "doctor" ||
        user.role === "therapist"
          ? user.verificationStatus === "verified"
            ? "Login successful."
            : user.verificationStatus === "rejected"
            ? "Login successful, but your professional application was rejected. Contact the administrator for assistance."
            : "Login successful. Your account is awaiting admin verification."
          : "Login successful.",

      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};
