
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // ==========================================
    // BASIC USER INFORMATION
    // ==========================================

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    profileImage: {
      type: String,
      trim: true,
      default: "",
    },

    // ==========================================
    // USER ROLE
    // ==========================================

    role: {
      type: String,
      enum: ["parent", "therapist", "doctor", "admin"],
      required: true,
      default: "parent",
    },

    // ==========================================
    // PREFERRED LANGUAGE
    // ==========================================

    language: {
      type: String,
      enum: ["en", "hi", "gu"],
      default: "en",
    },

    // ==========================================
    // PROFESSIONAL INFORMATION
    // ==========================================

    specialization: {
      type: String,
      trim: true,
      default: "",
    },

    verificationDocument: {
      type: String,
      trim: true,
      default: "",
    },

    // ==========================================
    // PROFESSIONAL VERIFICATION
    // ==========================================

    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },

    verificationReason: {
      type: String,
      trim: true,
      default: "",
    },

    // ==========================================
    // ACCOUNT STATUS
    // ==========================================

    isActive: {
      type: Boolean,
      default: true,
    },

    // ==========================================
    // LOGIN INFORMATION
    // ==========================================

    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
