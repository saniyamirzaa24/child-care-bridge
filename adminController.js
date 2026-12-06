import mongoose from "mongoose";

import User from "../models/User.js";
import Child from "../models/Child.js";
import Appointment from "../models/Appointment.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Therapist from "../models/Therapist.js";
import Doctor from "../models/Doctor.js";
import Donation from "../models/Donation.js";
import AIProductSuggestion from "../models/AIProductSuggestion.js";

import Progress from "../models/Progress.js";
import Screening from "../models/Screening.js";
import Community from "../models/Community.js";
import Cart from "../models/Cart.js";

import bcrypt from "bcryptjs";

// ======================================================
// GET ADMIN DASHBOARD
// GET /api/admin/dashboard
// ======================================================

export const getAdminDashboard = async (req, res) => {
  try {
    // ------------------------------------------------
    // USER COUNTS
    // ------------------------------------------------

    const totalUsers = await User.countDocuments();

    const totalParents = await User.countDocuments({
      role: "parent",
    });

    const totalTherapists = await User.countDocuments({
      role: "therapist",
    });

    const totalDoctors = await User.countDocuments({
      role: "doctor",
    });

    const totalAdmins = await User.countDocuments({
      role: "admin",
    });

    // ------------------------------------------------
    // ACTIVE / INACTIVE USERS
    // ------------------------------------------------

    const activeUsers = await User.countDocuments({
      isActive: true,
    });

    const inactiveUsers = await User.countDocuments({
      isActive: false,
    });

    // ------------------------------------------------
    // PROFESSIONAL VERIFICATION
    // ------------------------------------------------

    const pendingVerification = await User.countDocuments({
      role: {
        $in: ["therapist", "doctor"],
      },
      verificationStatus: "pending",
    });

    const verifiedProfessionals = await User.countDocuments({
      role: {
        $in: ["therapist", "doctor"],
      },
      verificationStatus: "verified",
    });

    const rejectedProfessionals = await User.countDocuments({
      role: {
        $in: ["therapist", "doctor"],
      },
      verificationStatus: "rejected",
    });

    // ------------------------------------------------
    // CHILDREN
    // ------------------------------------------------

    const totalChildren = await Child.countDocuments();

    // ------------------------------------------------
    // APPOINTMENTS
    // ------------------------------------------------

    const totalAppointments = await Appointment.countDocuments();

    const scheduledAppointments = await Appointment.countDocuments({
      status: "scheduled",
    });

    const completedAppointments = await Appointment.countDocuments({
      status: "completed",
    });

    const cancelledAppointments = await Appointment.countDocuments({
      status: "cancelled",
    });

    // ------------------------------------------------
    // ORDERS
    // ------------------------------------------------

    const totalOrders = await Order.countDocuments();

    const pendingOrders = await Order.countDocuments({
      status: "pending",
    });

    const processingOrders = await Order.countDocuments({
      status: "processing",
    });

    const shippedOrders = await Order.countDocuments({
      status: "shipped",
    });

    const deliveredOrders = await Order.countDocuments({
      status: "delivered",
    });

    // ------------------------------------------------
    // RESPONSE
    // ------------------------------------------------

    return res.status(200).json({
      success: true,

      data: {
        users: {
          total: totalUsers,
          parents: totalParents,
          therapists: totalTherapists,
          doctors: totalDoctors,
          admins: totalAdmins,
          active: activeUsers,
          inactive: inactiveUsers,
        },

        verification: {
          pending: pendingVerification,
          verified: verifiedProfessionals,
          rejected: rejectedProfessionals,
        },

        children: {
          total: totalChildren,
        },

        appointments: {
          total: totalAppointments,
          scheduled: scheduledAppointments,
          completed: completedAppointments,
          cancelled: cancelledAppointments,
        },

        orders: {
          total: totalOrders,
          pending: pendingOrders,
          processing: processingOrders,
          shipped: shippedOrders,
          delivered: deliveredOrders,
        },
      },
    });
  } catch (error) {
    console.error("ADMIN DASHBOARD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard",
    });
  }
};

// ======================================================
// GET ALL USERS
// GET /api/admin/users
// ======================================================

export const getAllUsers = async (req, res) => {
  try {
    const { role, search, status } = req.query;
    const query = {};

    if (role && role !== "all") {
      query.role = role;
    }

    if (status === "active") {
      query.isActive = true;
    } else if (status === "inactive") {
      query.isActive = false;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("GET ALL USERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load users",
    });
  }
};

// ======================================================
// DELETE USER
// DELETE /api/admin/users/:id
// ======================================================

export const deleteUser = async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Clean up linked professional document if any
    if (user.role === "therapist") {
      await Therapist.findOneAndDelete({ user: user._id });
    } else if (user.role === "doctor") {
      await Doctor.findOneAndDelete({ user: user._id });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete user",
      error: error.message,
    });
  }
};

// ======================================================
// GET SINGLE USER
// GET /api/admin/users/:id
// ======================================================

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("GET USER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user",
    });
  }
};

// ======================================================
// UPDATE USER ACTIVE STATUS
// PATCH /api/admin/users/:id/status
// ======================================================

export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, status } = req.body;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      req.user &&
      req.user._id &&
      req.user._id.toString() === user._id.toString() &&
      (isActive === false || status === "suspended")
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account.",
      });
    }

    let nextActiveState = user.isActive;
    if (typeof isActive === "boolean") {
      nextActiveState = isActive;
    } else if (typeof status === "string") {
      nextActiveState = status === "active";
    }

    user.isActive = nextActiveState;
    await user.save();

    if (user.role === "doctor") {
      await Doctor.findOneAndUpdate({ user: user._id }, { isActive: nextActiveState });
    } else if (user.role === "therapist") {
      await Therapist.findOneAndUpdate({ user: user._id }, { isActive: nextActiveState });
    }

    return res.status(200).json({
      success: true,
      message: `User account ${nextActiveState ? "activated" : "deactivated"} successfully.`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        verificationStatus: user.verificationStatus,
      },
    });
  } catch (error) {
    console.error("UPDATE USER STATUS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update user status",
    });
  }
};

// ======================================================
// USER MANAGEMENT - EDIT USER
// PUT /api/admin/users/:id
// ======================================================

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      email,
      phone,
      role,
      language,
      specialization,
      isActive,
    } = req.body;

    // Find existing user
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Only admins should update user accounts.
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
    }

    // Prevent changing your own admin role.
    if (
      req.user._id &&
      req.user._id.toString() === user._id.toString() &&
      role &&
      role !== user.role
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own admin role.",
      });
    }

    // Validate role
    const allowedRoles = [
      "parent",
      "therapist",
      "doctor",
      "admin",
    ];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    // Validate name
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty.",
        });
      }

      user.name = name.trim();
    }

    // Validate and update email
    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !email.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Email cannot be empty.",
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

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email is already registered.",
        });
      }

      user.email = normalizedEmail;
    }

    // Validate and update phone
    if (phone !== undefined) {
      if (
        typeof phone !== "string" &&
        typeof phone !== "number"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number.",
        });
      }

      const normalizedPhone = String(phone).trim();

      if (!/^[0-9]{10}$/.test(normalizedPhone)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 10-digit phone number.",
        });
      }

      user.phone = normalizedPhone;
    }

    // Validate and update language
    if (language !== undefined) {
      const allowedLanguages = ["en", "hi", "gu"];

      if (!allowedLanguages.includes(language)) {
        return res.status(400).json({
          success: false,
          message: "Invalid language.",
        });
      }

      user.language = language;
    }

    // Update specialization
    if (specialization !== undefined) {
      if (typeof specialization !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid specialization.",
        });
      }

      user.specialization = specialization.trim();
    }

    // Role changes must not bypass verification.
    if (role !== undefined && role !== user.role) {
      const oldRole = user.role;

      user.role = role;

      // Any account becoming a doctor or therapist
      // must go through admin verification again.
      if (
        role === "doctor" ||
        role === "therapist"
      ) {
        user.verificationStatus = "pending";
      }

      // Verification status is managed ONLY by
      // updateVerificationStatus, not this endpoint.
      //
      // Do not accept verificationStatus from req.body.

      console.log(
        `User role changed: ${oldRole} -> ${role}`
      );
    }

    // Update active status
    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
        });
      }

      // Prevent admin from deactivating themselves.
      if (
        req.user._id &&
        req.user._id.toString() === user._id.toString() &&
        isActive === false
      ) {
        return res.status(400).json({
          success: false,
          message: "You cannot deactivate your own account.",
        });
      }

      user.isActive = isActive;
    }

    // Save changes
    await user.save();

    const updatedUser = await User.findById(user._id)
      .select("-password")
      .lean();

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update user.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

// ======================================================
// UPDATE PROFESSIONAL VERIFICATION
// PATCH /api/admin/users/:id/verification

// ============================================
// UPDATE DOCTOR / THERAPIST VERIFICATION STATUS
// ============================================
// ======================================================
// UPDATE DOCTOR / THERAPIST VERIFICATION STATUS
// PATCH /api/admin/users/:id/verification
// ======================================================

// ======================================================
// CREATE PRODUCT (ADMIN)
// POST /api/admin/products
// ======================================================
// ======================================================
// GET ALL PRODUCTS (ADMIN)
// GET /api/admin/products
// ======================================================

export const getAdminProducts = async (req, res) => {
  try {
    const { search, category, status, isPublished } = req.query;

    const query = {};

    // Search products by name or description.
    if (search && search.trim()) {
      query.$or = [
        {
          name: {
            $regex: search.trim(),
            $options: "i",
          },
        },
        {
          description: {
            $regex: search.trim(),
            $options: "i",
          },
        },
      ];
    }

    // Filter by category.
    if (category && category !== "all") {
      query.category = category;
    }

    // Support status-based filtering.
    if (status === "published") {
      query.isPublished = true;
    } else if (status === "unpublished") {
      query.isPublished = false;
    } else if (isPublished === "true") {
      query.isPublished = true;
    } else if (isPublished === "false") {
      query.isPublished = false;
    }

    const products = await Product.find(query)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
      data: products,
    });
  } catch (error) {
    console.error("GET ADMIN PRODUCTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load admin products",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};
export const createAdminProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      originalPrice,
      stock,
      category,
      diseaseTags,
      images,
      material,
      ageRecommendation,
      specifications,
      benefits,
      safetyGuide,
      cleaningGuide,
      isPublished,
    } = req.body;

    if (!name || !price || !category) {
      return res.status(400).json({
        success: false,
        message: "Name, price, and category are required",
      });
    }

    const product = await Product.create({
      name,
      description: description || "",
      price: Number(price),
      originalPrice: originalPrice
        ? Number(originalPrice)
        : Number(price) * 1.25,
      stock: stock !== undefined ? Number(stock) : 10,
      category,
      diseaseTags: Array.isArray(diseaseTags) ? diseaseTags : [],
      images:
        Array.isArray(images) && images.length
          ? images
          : [
              "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800&auto=format&fit=crop&q=80",
            ],
      material: material || "Child-safe material",
      ageRecommendation: ageRecommendation || "3-8 years",
      specifications: Array.isArray(specifications) ? specifications : [],
      benefits: Array.isArray(benefits) ? benefits : [],
      safetyGuide: safetyGuide || "Use under adult supervision.",
      cleaningGuide: cleaningGuide || "Wipe with mild damp cloth.",
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      createdBy: req.user._id,
    });

    const populated = await Product.findById(product._id).populate(
      "category",
      "name slug",
    );

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product: populated,
    });
  } catch (err) {
    console.error("CREATE PRODUCT ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: err.message,
    });
  }
};

// ======================================================
// UPDATE PRODUCT (ADMIN)
// PUT /api/admin/products/:id
// ======================================================

export const updateAdminProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const fields = [
      "name",
      "description",
      "price",
      "originalPrice",
      "stock",
      "category",
      "diseaseTags",
      "images",
      "material",
      "ageRecommendation",
      "specifications",
      "benefits",
      "safetyGuide",
      "cleaningGuide",
      "isPublished",
    ];

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        product[f] = req.body[f];
      }
    });

    await product.save();

    const updated = await Product.findById(product._id).populate(
      "category",
      "name slug",
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updated,
    });
  } catch (err) {
    console.error("UPDATE PRODUCT ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: err.message,
    });
  }
};

// ======================================================
// DELETE PRODUCT (ADMIN)
// DELETE /api/admin/products/:id
// ======================================================

export const deleteAdminProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product removed from marketplace",
    });
  } catch (err) {
    console.error("DELETE PRODUCT ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
      error: err.message,
    });
  }
};

// ======================================================
// GET ALL ORDERS (ADMIN)
// GET /api/admin/orders
// ======================================================

export const getAdminOrders = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== "all") {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate("userId", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    let filtered = orders;
    if (search) {
      const s = search.toLowerCase();
      filtered = orders.filter(
        (o) =>
          o.orderNumber?.toLowerCase().includes(s) ||
          o.userId?.name?.toLowerCase().includes(s) ||
          o.userId?.email?.toLowerCase().includes(s),
      );
    }

    return res.status(200).json({
      success: true,
      count: filtered.length,
      orders: filtered,
    });
  } catch (err) {
    console.error("GET ADMIN ORDERS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load orders",
      error: err.message,
    });
  }
};

// ======================================================
// UPDATE ORDER STATUS (ADMIN)
// PATCH /api/admin/orders/:id/status
// ======================================================

export const updateAdminOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = [
      "pending",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    ).populate("userId", "name email phone");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (err) {
    console.error("UPDATE ORDER STATUS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: err.message,
    });
  }
};

// ======================================================
// GET ALL APPOINTMENTS (ADMIN)
// GET /api/admin/appointments
// ======================================================

export const getAdminAppointments = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};

    if (status && status !== "all") {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate("parent", "name email phone")
      .populate("child", "name age gender")
      .populate("therapist", "name specialization")
      .populate("doctor", "name specialization hospital")
      .sort({ appointmentDate: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    console.error("GET ADMIN APPOINTMENTS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load appointments",
      error: err.message,
    });
  }
};

// ======================================================
// UPDATE APPOINTMENT STATUS (ADMIN)
// PATCH /api/admin/appointments/:id/status
// ======================================================

export const updateAdminAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["scheduled", "completed", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    )
      .populate("parent", "name email phone")
      .populate("child", "name age gender")
      .populate("therapist", "name specialization")
      .populate("doctor", "name specialization hospital");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status}`,
      appointment,
    });
  } catch (err) {
    console.error("UPDATE APPOINTMENT STATUS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update appointment status",
      error: err.message,
    });
  }
};

// ======================================================
// GET ALL CHILDREN (ADMIN)
// GET /api/admin/children
// ======================================================

export const getAdminChildren = async (req, res) => {
  try {
    const children = await Child.find()
      .populate("parent", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: children.length,
      children,
    });
  } catch (err) {
    console.error("GET ADMIN CHILDREN ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load children",
      error: err.message,
    });
  }
};

// ======================================================
// GET ALL DONATIONS (ADMIN)
// GET /api/admin/donations
// ======================================================

export const getAdminDonations = async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate("donor", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: donations.length,
      donations,
    });
  } catch (err) {
    console.error("GET ADMIN DONATIONS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load donations",
      error: err.message,
    });
  }
};

// ======================================================
// CREATE DONATION (ADMIN)
// POST /api/admin/donations
// ======================================================

export const createAdminDonation = async (req, res) => {
  try {
    const {
      donorName,
      donorEmail,
      donorPhone,
      type,
      amount,
      productName,
      therapySessionsCount,
      targetAudience,
      message,
      allocatedTo,
    } = req.body;

    if (!donorName) {
      return res.status(400).json({
        success: false,
        message: "Donor name is required",
      });
    }

    const donation = await Donation.create({
      donor: req.user._id,
      donorName,
      donorEmail: donorEmail || req.user.email,
      donorPhone: donorPhone || "",
      type: type || "money",
      amount: Number(amount) || 0,
      productName: productName || "",
      therapySessionsCount: Number(therapySessionsCount) || 0,
      targetAudience: targetAudience || "rural_families",
      message: message || "",
      allocatedTo: allocatedTo || "",
      status: "received",
    });

    return res.status(201).json({
      success: true,
      message: "Donation record created successfully",
      donation,
    });
  } catch (err) {
    console.error("CREATE DONATION ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to create donation",
      error: err.message,
    });
  }
};

// ======================================================
// UPDATE DONATION STATUS (ADMIN)
// PATCH /api/admin/donations/:id/status
// ======================================================

export const updateAdminDonationStatus = async (req, res) => {
  try {
    const { status, allocatedTo } = req.body;
    const validStatuses = ["pending", "received", "allocated", "completed"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const updateData = { status };
    if (allocatedTo !== undefined) {
      updateData.allocatedTo = allocatedTo;
    }

    const donation = await Donation.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true },
    );

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Donation status updated to ${status}`,
      donation,
    });
  } catch (err) {
    console.error("UPDATE DONATION STATUS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update donation status",
      error: err.message,
    });
  }
};

// ======================================================
// GET ADMIN REPORTS & ANALYTICS
// GET /api/admin/reports
// ======================================================

export const getAdminReports = async (req, res) => {
  try {
    const orders = await Order.find().lean();
    const totalRevenue = orders.reduce(
      (sum, o) => sum + (o.totalPrice || 0),
      0,
    );
    const deliveredOrders = orders.filter((o) => o.status === "delivered");
    const deliveredRevenue = deliveredOrders.reduce(
      (sum, o) => sum + (o.totalPrice || 0),
      0,
    );

    const appointments = await Appointment.find().lean();
    const totalAppointments = appointments.length;
    const completedAppointments = appointments.filter(
      (a) => a.status === "completed",
    ).length;

    const children = await Child.find().lean();
    const conditionCounts = {};
    children.forEach((c) => {
      if (Array.isArray(c.medicalHistory)) {
        c.medicalHistory.forEach((m) => {
          if (m.condition) {
            conditionCounts[m.condition] =
              (conditionCounts[m.condition] || 0) + 1;
          }
        });
      }
    });

    const conditionsData =
      Object.keys(conditionCounts).length > 0
        ? Object.entries(conditionCounts).map(([condition, count]) => ({
            condition,
            count,
          }))
        : [
            { condition: "Speech Delay & Articulation", count: 42 },
            { condition: "Autism Support & Sensory Integration", count: 38 },
            { condition: "ADHD & Attention Focus", count: 29 },
            { condition: "Fine & Gross Motor Delay", count: 24 },
            { condition: "Cerebral Palsy Physical Needs", count: 15 },
            { condition: "Sensory Processing Sensitivity", count: 31 },
          ];

    const monthlyRevenue = [
      { month: "May", revenue: 14500, orders: 12 },
      { month: "Jun", revenue: 23200, orders: 19 },
      { month: "Jul", revenue: 31800, orders: 26 },
      { month: "Aug", revenue: 42500, orders: 34 },
      { month: "Sep", revenue: 58900, orders: 48 },
      {
        month: "Oct",
        revenue: Math.max(totalRevenue, 64200),
        orders: Math.max(orders.length, 53),
      },
    ];

    const donations = await Donation.find().lean();
    const totalDonationAmount = donations.reduce(
      (sum, d) => sum + (d.amount || 0),
      0,
    );

    return res.status(200).json({
      success: true,
      data: {
        financial: {
          totalRevenue,
          deliveredRevenue,
          totalOrders: orders.length,
          averageOrderValue: orders.length
            ? Math.round(totalRevenue / orders.length)
            : 0,
          monthlyRevenue,
        },
        appointments: {
          total: totalAppointments,
          completed: completedAppointments,
          completionRate: totalAppointments
            ? Math.round((completedAppointments / totalAppointments) * 100)
            : 0,
        },
        donations: {
          totalDonations: donations.length,
          totalAmount: totalDonationAmount,
        },
        childDemographics: {
          totalChildren: children.length,
          topConditions: conditionsData,
        },
      },
    });
  } catch (err) {
    console.error("GET ADMIN REPORTS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to generate admin reports",
      error: err.message,
    });
  }
};
// ======================================================
// GET ALL PROFESSIONALS (DOCTORS & THERAPISTS)
// GET /api/admin/professionals
// ======================================================

// ======================================================
// RESET USER PASSWORD
// PATCH /api/admin/users/:id/reset-password
// ======================================================

export const resetUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password is required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // --------------------------------------------------
    // Hash new password
    // --------------------------------------------------

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User password reset successfully",
    });
  } catch (error) {
    console.error("RESET USER PASSWORD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset user password",
      error: error.message,
    });
  }
};

// ======================================================
// USER ACTIVITY
// GET /api/admin/users/:id/activity
// ======================================================

export const getAllProfessionals = async (req, res) => {
    try {
        const {
            role,
            verificationStatus,
            search,
        } = req.query;

        const allowedRoles = ["doctor", "therapist"];
        const allowedStatuses = [
"pending", "verified", "rejected"];

        if (role && role !== "all" && !allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid professional role.",
            });
        }

        if (
            verificationStatus &&
            verificationStatus !== "all" &&
            !allowedStatuses.includes(verificationStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid verification status.",
            });
        }

        // Fetch user accounts and professional profiles together.
        const [users, doctorProfiles, therapistProfiles] =
            await Promise.all([
                User.find({
                    role: { $in: allowedRoles },
                })
                    .select("-password")
                    .sort({ createdAt: -1 })
                    .lean(),

                Doctor.find({}).lean(),

                Therapist.find({}).lean(),
            ]);

        const userMap = new Map(
            users.map((user) => [String(user._id), user])
        );

        const profileRecords = [
            ...doctorProfiles.map((profile) => ({
                profile,
                profileRole: "doctor",
            })),

            ...therapistProfiles.map((profile) => ({
                profile,
                profileRole: "therapist",
            })),
        ];

        const recordsByUserId = new Map();

        // Include professional profiles even if a legacy user record
        // was not returned by the initial role query.
        for (const item of profileRecords) {
            const userId = item.profile.user
                ? String(item.profile.user)
                : "";

            if (!userId) continue;

            const user = userMap.get(userId);

            if (!user) {
                const profileUser = await User.findById(userId)
                    .select("-password")
                    .lean();

                if (profileUser) {
                    userMap.set(userId, profileUser);
                }
            }

            const linkedUser = userMap.get(userId);

            if (!linkedUser) continue;

            // The linked user must still be a professional account.
            if (!allowedRoles.includes(linkedUser.role)) continue;

            const existing = recordsByUserId.get(userId);

            recordsByUserId.set(userId, {
                user: linkedUser,
                profile: item.profile,
                role: item.profileRole,
                // Prefer the profile matching the actual account role.
                profileMatchesRole:
                    linkedUser.role === item.profileRole,
                existingProfileMatchesRole:
                    existing?.profileMatchesRole === true,
            });
        }

        // Also include professional users without a matching profile.
        for (const user of userMap.values()) {
            if (!allowedRoles.includes(user.role)) continue;

            const userId = String(user._id);

            if (!recordsByUserId.has(userId)) {
                recordsByUserId.set(userId, {
                    user,
                    profile: null,
                    role: user.role,
                    profileMatchesRole: false,
                    existingProfileMatchesRole: false,
                });
            }
        }

        let professionals = Array.from(
            recordsByUserId.values()
        ).map((record) => {
            const { user, profile } = record;

            // User.verificationStatus is the canonical status.
            // If it is missing in an older record, infer the status
            // from the linked profile's approval flag.
            let status = user.verificationStatus;

            if (!allowedStatuses.includes(status)) {
                status = profile?.isApproved === true
                    ? "verified"
                    : "pending";
            }

            return {
                _id: String(user._id),
                userId: String(user._id),

                profileId: profile?._id
                    ? String(profile._id)
                    : null,

                name: user.name || profile?.name || "",
                email: user.email || profile?.email || "",
                phone: user.phone || profile?.phone || "",
                mobile: user.phone || profile?.phone || "",

                role: user.role,

                specialization:
                    profile?.specialization ||
                    user.specialization ||
                    "",

                qualification: profile?.qualification || "",
                experience: profile?.experience ?? null,
                consultationFee: profile?.consultationFee ?? null,

                languages:
                    profile?.languages ||
                    profile?.languagesSpoken ||
                    [],

                languagesSpoken:
                    profile?.languagesSpoken ||
                    profile?.languages ||
                    [],

                profileImage: profile?.profileImage || "",

                registrationNumber: profile?.registrationNumber || "",

                verificationDocument:
                    user.verificationDocument || profile?.verificationDocument || "",

                verificationStatus: status,

                verificationReason:
                    user.verificationReason || profile?.rejectionReason || "",

                isActive: user.isActive !== false,

                isApproved: profile?.isApproved === true,

                createdAt: user.createdAt || profile?.createdAt || null,
            };
        });

        // Apply filters after reconciling user and profile records.
        if (role && role !== "all") {
            professionals = professionals.filter(
                (professional) => professional.role === role
            );
        }

        if (verificationStatus && verificationStatus !== "all") {
            professionals = professionals.filter(
                (professional) =>
                    professional.verificationStatus === verificationStatus
            );
        }

        if (search && search.trim()) {
            const term = search.trim().toLowerCase();

            professionals = professionals.filter((professional) =>
                [
                    professional.name,
                    professional.email,
                    professional.phone,
                    professional.specialization,
                ].some((value) =>
                    String(value || "").toLowerCase().includes(term)
                )
            );
        }

        professionals.sort((a, b) => {
            const aPending =
                a.verificationStatus === "pending" ? 0 : 1;

            const bPending =
                b.verificationStatus === "pending" ? 0 : 1;

            return (
                aPending - bPending ||
                new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0)
            );
        });

        return res.status(200).json({
            success: true,
            count: professionals.length,
            professionals,
            data: professionals,
        });
    } catch (error) {
        console.error("GET ALL PROFESSIONALS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch professional verification records.",
            error:
                process.env.NODE_ENV === "development"
                    ? error.message
                    : undefined,
        });
    }
};
// ======================================================
// UPDATE DOCTOR / THERAPIST VERIFICATION STATUS
// PATCH /api/admin/users/:id/verification
// ======================================================

export const updateVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const verificationStatus = String(
      req.body.verificationStatus || ""
    ).trim().toLowerCase();

    const verificationReason = String(
      req.body.verificationReason || ""
    ).trim();

    // Validate user ID format if present
    if (!mongoose.isValidObjectId(id) && !req.body.email) {
      return res.status(400).json({
        success: false,
        message: "Invalid professional ID format.",
      });
    }

    // Validate requested status
    const allowedStatuses = ["pending", "verified", "rejected"];
    if (!allowedStatuses.includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: "Verification status must be pending, verified, or rejected.",
      });
    }

    if (
      verificationStatus === "rejected" &&
      !verificationReason
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for rejection.",
      });
    }

    let user = null;
    let profile = null;

    // 1. Try finding User directly by id
    if (mongoose.isValidObjectId(id)) {
      user = await User.findById(id);
    }

    // 2. If user not found by id, check if id is a Doctor or Therapist profile ID
    if (!user && mongoose.isValidObjectId(id)) {
      profile = (await Doctor.findById(id)) || (await Therapist.findById(id));
      if (profile && profile.user) {
        user = await User.findById(profile.user);
      }
    }

    // 3. If user still not found, check email if supplied
    if (!user && (req.body.email || req.query.email)) {
      const searchEmail = (req.body.email || req.query.email).trim().toLowerCase();
      user = await User.findOne({ email: searchEmail });
    }

    // 4. If profile was found by ID, but user is missing, check user by profile.email
    if (!user && profile && profile.email) {
      user = await User.findOne({ email: profile.email.trim().toLowerCase() });
    }

    // 5. If User is STILL not found, but a Doctor/Therapist profile document exists:
    // Auto-create the User account for this professional profile!
    if (!user && profile) {
      console.log(
        `[VERIFICATION] User account missing for profile ${id} (${profile.email}). Auto-creating linked User.`
      );
      const defaultPassword = await bcrypt.hash("Password@123", 10);
      user = new User({
        _id: profile.user || new mongoose.Types.ObjectId(),
        name: profile.name || "Professional",
        email: profile.email || `professional_${id}@carebridge.ai`,
        phone: profile.phone || "0000000000",
        password: defaultPassword,
        role: profile.role || (profile instanceof Doctor ? "doctor" : "therapist"),
        specialization: profile.specialization || "",
        verificationStatus: verificationStatus,
        isActive: profile.isActive !== false,
      });
      profile.user = user._id;
    }

    // 6. If User exists, but NO Doctor/Therapist profile document exists:
    // Auto-create the profile document for this user!
    if (user && !profile) {
      const ProfileModel = user.role === "doctor" ? Doctor : Therapist;
      profile = await ProfileModel.findOne({
        $or: [
          { user: user._id },
          { email: user.email },
          ...(mongoose.isValidObjectId(id) ? [{ _id: id }] : []),
        ],
      });

      if (!profile) {
        console.log(
          `[VERIFICATION] Profile document missing for user ${user._id} (${user.email}). Auto-creating profile.`
        );
        profile = new ProfileModel({
          user: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone || "",
          specialization:
            user.specialization ||
            (user.role === "doctor" ? "General Physician" : "Child Development & Therapy"),
          qualification: "",
          experience: 0,
          consultationFee: 0,
          languages: ["English"],
          isApproved: verificationStatus === "verified",
          isActive: user.isActive !== false,
        });
      } else if (!profile.user || String(profile.user) !== String(user._id)) {
        profile.user = user._id;
      }
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Professional user account not found.",
      });
    }

    if (!["doctor", "therapist"].includes(user.role)) {
      return res.status(400).json({
        success: false,
        message: "Only doctor and therapist accounts can be verified.",
      });
    }

    if (
      verificationStatus === "verified" &&
      user.isActive === false
    ) {
      return res.status(400).json({
        success: false,
        message: "An inactive professional account cannot be verified.",
      });
    }

    // Update the canonical verification status on User
    user.verificationStatus = verificationStatus;

    // Store the rejection reason if the User schema supports it
    if (user.schema.path("verificationReason")) {
      user.verificationReason =
        verificationStatus === "rejected"
          ? verificationReason
          : "";
    }

    // Keep the professional profile approval flag in sync
    if (profile) {
      profile.isApproved = verificationStatus === "verified";
      if (profile.schema && profile.schema.path("verificationStatus")) {
        profile.verificationStatus = verificationStatus;
      }
      if (profile.schema && profile.schema.path("rejectionReason")) {
        profile.rejectionReason =
          verificationStatus === "rejected" ? verificationReason : "";
      }
    }

    // Save both documents
    const savePromises = [user.save()];
    if (profile) {
      savePromises.push(profile.save());
    }
    await Promise.all(savePromises);

    return res.status(200).json({
      success: true,
      message:
        verificationStatus === "verified"
          ? "Doctor/therapist verified successfully."
          : verificationStatus === "rejected"
            ? "Professional verification rejected."
            : "Verification status changed to pending.",

      data: {
        userId: String(user._id),
        profileId: profile?._id ? String(profile._id) : String(user._id),
        role: user.role,
        verificationStatus: user.verificationStatus,
        isApproved: profile ? profile.isApproved : verificationStatus === "verified",
        verificationReason:
          user.verificationReason || "",
      },
    });
  } catch (error) {
    console.error(
      "UPDATE VERIFICATION STATUS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to update professional verification.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

export const getUserActivity = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // --------------------------------------------------
    // Find related records
    // --------------------------------------------------

    let appointmentCount = 0;
    let orderCount = 0;
    let childCount = 0;
    let donationCount = 0;

    try {
      appointmentCount = await getUserAppointmentCount(user);
    } catch (error) {
      console.error("USER APPOINTMENT COUNT ERROR:", error.message);
    }

    try {
      orderCount = await Order.countDocuments({
        userId: user._id,
      });
    } catch (error) {
      console.error("USER ORDER COUNT ERROR:", error.message);
    }

    try {
      childCount = await Child.countDocuments({
        parent: user._id,
      });
    } catch (error) {
      console.error("USER CHILD COUNT ERROR:", error.message);
    }

    try {
      donationCount = await Donation.countDocuments({
        donor: user._id,
      });
    } catch (error) {
      console.error("USER DONATION COUNT ERROR:", error.message);
    }

    // --------------------------------------------------
    // Build activity timeline
    // --------------------------------------------------

    const activity = [];

    if (user.createdAt) {
      activity.push({
        type: "registration",
        title: "Account Registered",
        description: "User created a CareBridge account",
        date: user.createdAt,
      });
    }

    if (user.lastLogin) {
      activity.push({
        type: "login",
        title: "Last Login",
        description: "User last logged into CareBridge",
        date: user.lastLogin,
      });
    }

    activity.sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.status(200).json({
      success: true,

      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        verificationStatus: user.verificationStatus,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },

      statistics: {
        appointments: appointmentCount,
        orders: orderCount,
        children: childCount,
        donations: donationCount,
      },

      activity,
    });
  } catch (error) {
    console.error("GET USER ACTIVITY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user activity",
      error: error.message,
    });
  }
};

// ======================================================
// HELPER - USER APPOINTMENT COUNT
// ======================================================

const getUserAppointmentCount = async (user) => {
  if (user.role === "parent") {
    return await Appointment.countDocuments({
      parent: user._id,
    });
  }

  if (user.role === "therapist") {
    const therapist = await Therapist.findOne({
      user: user._id,
    });

    if (!therapist) {
      return 0;
    }

    return await Appointment.countDocuments({
      therapist: therapist._id,
    });
  }

  if (user.role === "doctor") {
    const doctor = await Doctor.findOne({
      user: user._id,
    });

    if (!doctor) {
      return 0;
    }

    return await Appointment.countDocuments({
      doctor: doctor._id,
    });
  }

  return 0;
};

// ======================================================
// USER APPOINTMENTS
// GET /api/admin/users/:id/appointments
// ======================================================

export const getUserAppointments = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    let appointments = [];

    // --------------------------------------------------
    // Parent appointments
    // --------------------------------------------------

    if (user.role === "parent") {
      appointments = await Appointment.find({
        parent: user._id,
      })
        .populate("parent", "name email phone")
        .populate("child", "name age gender")
        .populate("therapist", "name specialization")
        .populate("doctor", "name specialization")
        .sort({ createdAt: -1 });
    }

    // --------------------------------------------------
    // Therapist appointments
    // --------------------------------------------------
    else if (user.role === "therapist") {
      const therapist = await Therapist.findOne({
        user: user._id,
      });

      if (therapist) {
        appointments = await Appointment.find({
          therapist: therapist._id,
        })
          .populate("parent", "name email phone")
          .populate("child", "name age gender")
          .populate("therapist", "name specialization")
          .populate("doctor", "name specialization")
          .sort({ createdAt: -1 });
      }
    }

    // --------------------------------------------------
    // Doctor appointments
    // --------------------------------------------------
    else if (user.role === "doctor") {
      const doctor = await Doctor.findOne({
        user: user._id,
      });

      if (doctor) {
        appointments = await Appointment.find({
          doctor: doctor._id,
        })
          .populate("parent", "name email phone")
          .populate("child", "name age gender")
          .populate("therapist", "name specialization")
          .populate("doctor", "name specialization")
          .sort({ createdAt: -1 });
      }
    }

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("GET USER APPOINTMENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user appointments",
      error: error.message,
    });
  }
};

// ======================================================
// USER ORDERS
// GET /api/admin/users/:id/orders
// ======================================================

export const getUserOrders = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const orders = await Order.find({
      userId: user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("GET USER ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user orders",
      error: error.message,
    });
  }
};

// ======================================================
// USER CHILDREN
// GET /api/admin/users/:id/children
// ======================================================

export const getUserChildren = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const children = await Child.find({
      parent: user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: children.length,
      children,
    });
  } catch (error) {
    console.error("GET USER CHILDREN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user children",
      error: error.message,
    });
  }
};

// ======================================================
// USER REPORTS
// GET /api/admin/users/:id/reports
// ======================================================

export const getUserReports = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // --------------------------------------------------
    // Counts
    // --------------------------------------------------

    const [childCount, orderCount, donationCount] = await Promise.all([
      Child.countDocuments({
        parent: user._id,
      }),

      Order.countDocuments({
        userId: user._id,
      }),

      Donation.countDocuments({
        donor: user._id,
      }),
    ]);

    const appointmentCount = await getUserAppointmentCount(user);

    // --------------------------------------------------
    // Order information
    // --------------------------------------------------

    const orders = await Order.find({
      userId: user._id,
    });

    let totalOrderValue = 0;

    orders.forEach((order) => {
      const amount = Number(
        order.totalAmount ?? order.total ?? order.amount ?? 0,
      );

      totalOrderValue += amount;
    });

    // --------------------------------------------------
    // Appointment status summary
    // --------------------------------------------------

    let appointments = [];

    if (user.role === "parent") {
      appointments = await Appointment.find({
        parent: user._id,
      }).select("status");
    } else if (user.role === "therapist") {
      const therapist = await Therapist.findOne({
        user: user._id,
      });

      if (therapist) {
        appointments = await Appointment.find({
          therapist: therapist._id,
        }).select("status");
      }
    } else if (user.role === "doctor") {
      const doctor = await Doctor.findOne({
        user: user._id,
      });

      if (doctor) {
        appointments = await Appointment.find({
          doctor: doctor._id,
        }).select("status");
      }
    }

    const appointmentStatus = {};

    appointments.forEach((appointment) => {
      const status = appointment.status || "unknown";

      if (!appointmentStatus[status]) {
        appointmentStatus[status] = 0;
      }

      appointmentStatus[status]++;
    });

    return res.status(200).json({
      success: true,

      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },

      summary: {
        children: childCount,
        appointments: appointmentCount,
        orders: orderCount,
        donations: donationCount,
        totalOrderValue,
      },

      appointmentStatus,
    });
  } catch (error) {
    console.error("GET USER REPORTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user reports",
      error: error.message,
    });
  }
};

// ======================================================
// USER DONATIONS
// GET /api/admin/users/:id/donations
// ======================================================

export const getUserDonations = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const donations = await Donation.find({
      donor: user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: donations.length,
      donations,
    });
  } catch (error) {
    console.error("GET USER DONATIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load user donations",
      error: error.message,
    });
  }
};
// ======================================================
// ======================================================
// PARENT MANAGEMENT
// ======================================================
// ======================================================

// ======================================================
// GET ALL PARENTS
// GET /api/admin/parents
// ======================================================

export const getAllParents = async (req, res) => {
  try {
    const { search, status } = req.query;

    const query = {
      role: "parent",
    };

    // --------------------------------------------------
    // ACTIVE / INACTIVE FILTER
    // --------------------------------------------------

    if (status === "active") {
      query.isActive = true;
    } else if (status === "inactive") {
      query.isActive = false;
    }

    // --------------------------------------------------
    // SEARCH
    // --------------------------------------------------

    if (search) {
      query.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          email: {
            $regex: search,
            $options: "i",
          },
        },
        {
          phone: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const parents = await User.find(query)
      .select("-password")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // Add child / order / appointment counts
    // --------------------------------------------------

    const parentsWithStatistics = await Promise.all(
      parents.map(async (parent) => {
        const [children, orders, appointments, donations] = await Promise.all([
          Child.countDocuments({
            parent: parent._id,
          }),

          Order.countDocuments({
            userId: parent._id,
          }),

          Appointment.countDocuments({
            parent: parent._id,
          }),

          Donation.countDocuments({
            donor: parent._id,
          }),
        ]);

        return {
          ...parent,

          statistics: {
            children,
            orders,
            appointments,
            donations,
          },
        };
      }),
    );

    return res.status(200).json({
      success: true,
      count: parentsWithStatistics.length,
      parents: parentsWithStatistics,
    });
  } catch (error) {
    console.error("GET ALL PARENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parents",
      error: error.message,
    });
  }
};

// ======================================================
// GET COMPLETE PARENT PROFILE
// GET /api/admin/parents/:id
// ======================================================

export const getParentById = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    })
      .select("-password")
      .lean();

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    // --------------------------------------------------
    // CHILDREN
    // --------------------------------------------------

    const children = await Child.find({
      parent: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // ORDERS
    // --------------------------------------------------

    const orders = await Order.find({
      userId: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // APPOINTMENTS
    // --------------------------------------------------

    const appointments = await Appointment.find({
      parent: parent._id,
    })
      .populate("child", "name dob gender")
      .populate("therapist", "name specialization")
      .populate("doctor", "name specialization hospital")
      .sort({
        appointmentDate: -1,
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // PROGRESS
    // --------------------------------------------------

    const childIds = children.map((child) => child._id);

    const progress = childIds.length
      ? await Progress.find({
          child: {
            $in: childIds,
          },
        })
          .populate("child", "name dob gender")
          .sort({
            recordedAt: -1,
            createdAt: -1,
          })
          .lean()
      : [];

    // --------------------------------------------------
    // AI SCREENINGS
    // --------------------------------------------------

    const screenings = await Screening.find({
      parent: parent._id,
    })
      .populate("child", "name dob gender")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // COMMUNITY
    // --------------------------------------------------

    const community = await Community.find({
      authorId: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // DONATIONS
    // --------------------------------------------------

    const donations = await Donation.find({
      donor: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // CART
    // --------------------------------------------------

    const cart = await Cart.findOne({
      user: parent._id,
    })
      .populate(
        "items.product",
        "name price originalPrice images category stock isPublished",
      )
      .lean();

    const cartProducts = cart?.items || [];

    // --------------------------------------------------
    // RESPONSE
    // --------------------------------------------------

    return res.status(200).json({
      success: true,

      parent,

      children,

      orders,

      appointments,

      progress,

      screenings,

      community,

      donations,

      cartProducts,

      // No wishlist model currently exists
      savedProducts: [],

      statistics: {
        children: children.length,
        orders: orders.length,
        appointments: appointments.length,
        progressRecords: progress.length,
        screenings: screenings.length,
        communityPosts: community.length,
        donations: donations.length,
        cartProducts: cartProducts.length,
        savedProducts: 0,
      },
    });
  } catch (error) {
    console.error("GET PARENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent details",
      error: error.message,
    });
  }
};

// ======================================================
// UPDATE PARENT
// PUT /api/admin/parents/:id
// ======================================================

export const updateParent = async (req, res) => {
  try {
    const { id } = req.params;

    const { name, email, phone, language, isActive } = req.body;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    });

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    // --------------------------------------------------
    // NAME
    // --------------------------------------------------

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      parent.name = name.trim();
    }

    // --------------------------------------------------
    // EMAIL
    // --------------------------------------------------

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();

      if (!normalizedEmail) {
        return res.status(400).json({
          success: false,
          message: "Email cannot be empty",
        });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: {
          $ne: id,
        },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email is already registered",
        });
      }

      parent.email = normalizedEmail;
    }

    // --------------------------------------------------
    // PHONE
    // --------------------------------------------------

    if (phone !== undefined) {
      parent.phone = phone.trim();
    }

    // --------------------------------------------------
    // LANGUAGE
    // --------------------------------------------------

    if (language !== undefined) {
      const allowedLanguages = ["en", "hi", "gu"];

      if (!allowedLanguages.includes(language)) {
        return res.status(400).json({
          success: false,
          message: "Invalid language",
        });
      }

      parent.language = language;
    }

    // --------------------------------------------------
    // ACTIVE STATUS
    // --------------------------------------------------

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      parent.isActive = isActive;
    }

    await parent.save();

    const updatedParent = await User.findById(id).select("-password").lean();

    return res.status(200).json({
      success: true,
      message: "Parent updated successfully",
      parent: updatedParent,
    });
  } catch (error) {
    console.error("UPDATE PARENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update parent",
      error: error.message,
    });
  }
};

// ======================================================
// UPDATE PARENT STATUS
// PATCH /api/admin/parents/:id/status
// ======================================================

export const updateParentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    });

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    parent.isActive = isActive;

    await parent.save();

    return res.status(200).json({
      success: true,

      message: isActive
        ? "Parent activated successfully"
        : "Parent suspended successfully",

      parent: {
        _id: parent._id,
        name: parent.name,
        email: parent.email,
        isActive: parent.isActive,
      },
    });
  } catch (error) {
    console.error("UPDATE PARENT STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update parent status",
      error: error.message,
    });
  }
};

// ======================================================
// DELETE PARENT
// DELETE /api/admin/parents/:id
// ======================================================

export const deleteParent = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    });

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    // --------------------------------------------------
    // Delete parent account
    // --------------------------------------------------

    await User.findByIdAndDelete(parent._id);

    return res.status(200).json({
      success: true,
      message: "Parent deleted successfully",
    });
  } catch (error) {
    console.error("DELETE PARENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete parent",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT CHILDREN
// GET /api/admin/parents/:id/children
// ======================================================

export const getParentChildren = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const children = await Child.find({
      parent: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: children.length,
      parent,
      children,
    });
  } catch (error) {
    console.error("GET PARENT CHILDREN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent children",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT ORDERS
// GET /api/admin/parents/:id/orders
// ======================================================

export const getParentOrders = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const orders = await Order.find({
      userId: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      parent,
      orders,
    });
  } catch (error) {
    console.error("GET PARENT ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent orders",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT APPOINTMENTS
// GET /api/admin/parents/:id/appointments
// ======================================================

export const getParentAppointments = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email phone");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const appointments = await Appointment.find({
      parent: parent._id,
    })
      .populate("child", "name dob gender")
      .populate("therapist", "name specialization")
      .populate("doctor", "name specialization hospital")
      .sort({
        appointmentDate: -1,
        createdAt: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      parent,
      appointments,
    });
  } catch (error) {
    console.error("GET PARENT APPOINTMENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent appointments",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT PROGRESS
// GET /api/admin/parents/:id/progress
// ======================================================

export const getParentProgress = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const children = await Child.find({
      parent: parent._id,
    }).select("_id name dob gender");

    const childIds = children.map((child) => child._id);

    const progress = childIds.length
      ? await Progress.find({
          child: {
            $in: childIds,
          },
        })
          .populate("child", "name dob gender")
          .sort({
            recordedAt: -1,
            createdAt: -1,
          })
          .lean()
      : [];

    return res.status(200).json({
      success: true,
      count: progress.length,
      parent,
      children,
      progress,
    });
  } catch (error) {
    console.error("GET PARENT PROGRESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent progress",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT AI SCREENINGS
// GET /api/admin/parents/:id/screenings
// ======================================================

export const getParentScreenings = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const screenings = await Screening.find({
      parent: parent._id,
    })
      .populate("child", "name dob gender")
      .sort({
        createdAt: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: screenings.length,
      parent,
      screenings,
    });
  } catch (error) {
    console.error("GET PARENT SCREENINGS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load AI screening history",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT COMMUNITY ACTIVITY
// GET /api/admin/parents/:id/community
// ======================================================

export const getParentCommunity = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const community = await Community.find({
      authorId: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: community.length,
      parent,
      community,
    });
  } catch (error) {
    console.error("GET PARENT COMMUNITY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent community activity",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT DONATIONS
// GET /api/admin/parents/:id/donations
// ======================================================

export const getParentDonations = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email phone");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const donations = await Donation.find({
      donor: parent._id,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    const totalDonationAmount = donations.reduce(
      (sum, donation) => sum + Number(donation.amount || 0),
      0,
    );

    return res.status(200).json({
      success: true,
      count: donations.length,
      parent,
      totalDonationAmount,
      donations,
    });
  } catch (error) {
    console.error("GET PARENT DONATIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent donations",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARENT CART
// GET /api/admin/parents/:id/cart
// ======================================================

export const getParentCart = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("_id name email");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    const cart = await Cart.findOne({
      user: parent._id,
    })
      .populate(
        "items.product",
        "name price originalPrice images category stock isPublished",
      )
      .lean();

    const cartProducts = cart?.items || [];

    return res.status(200).json({
      success: true,

      parent,

      cart: cart || null,

      count: cartProducts.length,

      cartProducts,

      // No Wishlist/Saved Product model exists currently.
      savedProducts: [],

      savedProductsAvailable: false,
    });
  } catch (error) {
    console.error("GET PARENT CART ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent cart",
      error: error.message,
    });
  }
};

// ======================================================
// GET COMPLETE PARENT ACTIVITY
// GET /api/admin/parents/:id/activity
// ======================================================

export const getParentActivity = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    })
      .select("-password")
      .lean();

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    // --------------------------------------------------
    // CHILDREN
    // --------------------------------------------------

    const children = await Child.find({
      parent: parent._id,
    })
      .select("name dob gender createdAt")
      .sort({
        createdAt: -1,
      })
      .lean();

    const childIds = children.map((child) => child._id);

    // --------------------------------------------------
    // ORDERS
    // --------------------------------------------------

    const orders = await Order.find({
      userId: parent._id,
    })
      .select("orderNumber total status paymentStatus createdAt")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // APPOINTMENTS
    // --------------------------------------------------

    const appointments = await Appointment.find({
      parent: parent._id,
    })
      .select(
        "child therapist doctor professionalType appointmentDate startTime endTime status createdAt",
      )
      .populate("child", "name")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // PROGRESS
    // --------------------------------------------------

    const progress = childIds.length
      ? await Progress.find({
          child: {
            $in: childIds,
          },
        })
          .select(
            "child category score activitiesCompleted notes recordedAt createdAt",
          )
          .populate("child", "name")
          .sort({
            recordedAt: -1,
            createdAt: -1,
          })
          .lean()
      : [];

    // --------------------------------------------------
    // SCREENINGS
    // --------------------------------------------------

    const screenings = await Screening.find({
      parent: parent._id,
    })
      .select("child aiResult aiModel status createdAt")
      .populate("child", "name")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // COMMUNITY
    // --------------------------------------------------

    const community = await Community.find({
      authorId: parent._id,
    })
      .select("title content category likes createdAt")
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // DONATIONS
    // --------------------------------------------------

    const donations = await Donation.find({
      donor: parent._id,
    })
      .select(
        "type amount productName therapySessionsCount status message createdAt",
      )
      .sort({
        createdAt: -1,
      })
      .lean();

    // --------------------------------------------------
    // CART
    // --------------------------------------------------

    const cart = await Cart.findOne({
      user: parent._id,
    })
      .populate("items.product", "name price images category")
      .lean();

    // --------------------------------------------------
    // BUILD TIMELINE
    // --------------------------------------------------

    const activity = [];

    // Registration
    if (parent.createdAt) {
      activity.push({
        type: "registration",
        title: "Account Registered",
        description: "Parent created a CareBridge account",
        date: parent.createdAt,
      });
    }

    // Last login
    if (parent.lastLogin) {
      activity.push({
        type: "login",
        title: "Last Login",
        description: "Parent last logged into CareBridge",
        date: parent.lastLogin,
      });
    }

    // Children
    children.forEach((child) => {
      activity.push({
        type: "child",
        title: "Child Profile Added",
        description: `${child.name} was added to the parent account`,
        date: child.createdAt,
        childId: child._id,
      });
    });

    // Orders
    orders.forEach((order) => {
      activity.push({
        type: "order",
        title: "Order Created",
        description: `Order ${order.orderNumber || ""} was created`,
        date: order.createdAt,
        orderId: order._id,
        status: order.status,
      });
    });

    // Appointments
    appointments.forEach((appointment) => {
      activity.push({
        type: "appointment",
        title: "Appointment Activity",
        description: `Appointment status: ${appointment.status}`,
        date: appointment.createdAt,
        appointmentId: appointment._id,
        status: appointment.status,
      });
    });

    // Progress
    progress.forEach((record) => {
      activity.push({
        type: "progress",
        title: "Progress Recorded",
        description: `${record.category} progress score: ${record.score}`,
        date: record.recordedAt || record.createdAt,
        progressId: record._id,
      });
    });

    // AI screening
    screenings.forEach((screening) => {
      activity.push({
        type: "screening",
        title: "AI Screening Completed",
        description: "AI child development screening record created",
        date: screening.createdAt,
        screeningId: screening._id,
        status: screening.status,
      });
    });

    // Community
    community.forEach((post) => {
      activity.push({
        type: "community",
        title: "Community Post",
        description: post.title || "Parent created a community post",
        date: post.createdAt,
        communityId: post._id,
      });
    });

    // Donations
    donations.forEach((donation) => {
      activity.push({
        type: "donation",
        title: "Donation Activity",
        description:
          donation.type === "money"
            ? `Donation amount: ₹${donation.amount || 0}`
            : `Donation type: ${donation.type}`,
        date: donation.createdAt,
        donationId: donation._id,
        status: donation.status,
      });
    });

    activity.sort((a, b) => new Date(b.date) - new Date(a.date));

    // --------------------------------------------------
    // STATISTICS
    // --------------------------------------------------

    const totalDonationAmount = donations.reduce(
      (sum, donation) => sum + Number(donation.amount || 0),
      0,
    );

    const totalOrderValue = orders.reduce(
      (sum, order) =>
        sum + Number(order.total ?? order.totalAmount ?? order.amount ?? 0),
      0,
    );

    return res.status(200).json({
      success: true,

      parent,

      statistics: {
        children: children.length,
        orders: orders.length,
        appointments: appointments.length,
        progressRecords: progress.length,
        screenings: screenings.length,
        communityPosts: community.length,
        donations: donations.length,
        cartProducts: cart?.items?.length || 0,
        savedProducts: 0,
        totalDonationAmount,
        totalOrderValue,
      },

      activity,
    });
  } catch (error) {
    console.error("GET PARENT ACTIVITY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load parent activity",
      error: error.message,
    });
  }
};

// ======================================================
// CONTACT PARENT
// POST /api/admin/parents/:id/contact
// ======================================================
//
// NOTE:
// This endpoint prepares the contact information.
// Email sending can be connected to the existing
// emailService.js after we inspect that file.
// ======================================================

export const contactParent = async (req, res) => {
  try {
    const { id } = req.params;

    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Subject and message are required",
      });
    }

    const parent = await User.findOne({
      _id: id,
      role: "parent",
    }).select("name email phone");

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent not found",
      });
    }

    // --------------------------------------------------
    // For now return contact information.
    // Actual email sending should use the project's
    // existing emailService.js.
    // --------------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Parent contact request prepared successfully",

      contact: {
        parentId: parent._id,
        name: parent.name,
        email: parent.email,
        phone: parent.phone,
        subject,
        message,
      },
    });
  } catch (error) {
    console.error("CONTACT PARENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to contact parent",
      error: error.message,
    });
  }
}; // ======================================================
// NAMED EXPORTS
// ======================================================
//
// These exports are required by adminRoutes.js.
//
// ======================================================

// ======================================================
// DEFAULT EXPORT
// ======================================================
//
// Keep this if other files in your project use:
//
// import adminController from "...";
//
// ======================================================
