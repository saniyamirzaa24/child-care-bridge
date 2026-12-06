import dotenv from "dotenv";

// ======================================================
// LOAD ENVIRONMENT VARIABLES FIRST
// ======================================================

dotenv.config();

// ======================================================
// IMPORTS
// ======================================================

import express from "express";
import cors from "cors";

// ======================================================
// DATABASE
// ======================================================

import connectDB from "./config/db.js";
import progressRoutes from "./routes/progressRoutes.js";

// ======================================================
// ROUTES
// ======================================================

// ------------------------------------------------------
// AUTH ROUTES
// ------------------------------------------------------

import authRoutes from "./routes/authRoutes.js";

// ------------------------------------------------------
// PROFILE ROUTES
// ------------------------------------------------------

import profileRoutes from "./routes/profileRoutes.js";

// ------------------------------------------------------
// CHILD ROUTES
// ------------------------------------------------------

import childRoutes from "./routes/childRoutes.js";
import adminChildRoutes from "./routes/adminChildRoutes.js";
// ------------------------------------------------------
// THERAPY ROUTES
// ------------------------------------------------------

import therapyRoutes from "./routes/therapyRoutes.js";
import therapyRequestRoutes from "./routes/therapyRequestRoutes.js";

// ------------------------------------------------------
// ADMIN ROUTES
// ------------------------------------------------------

import adminRoutes from "./routes/adminRoutes.js";

// ------------------------------------------------------
// PRODUCT ROUTES
// ------------------------------------------------------

import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import aiProductRoutes from "./routes/aiProductRoutes.js";

// ------------------------------------------------------
// CART AND ORDER ROUTES
// ------------------------------------------------------

import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

// ------------------------------------------------------
// AI SCREENING ROUTES
// ------------------------------------------------------

import screeningRoutes from "./routes/screeningRoutes.js";

// ------------------------------------------------------
// THERAPIST / DOCTOR ROUTES
// ------------------------------------------------------

import therapistRoutes from "./routes/therapistRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";

// ------------------------------------------------------
// APPOINTMENT ROUTES
// ------------------------------------------------------

import appointmentRoutes from "./routes/appointmentRoutes.js";

// ------------------------------------------------------
// RECOMMENDATION ROUTES
// ------------------------------------------------------

import recommendationRoutes from "./routes/recommendationRoutes.js";
import adminVerificationRoutes
    from "./routes/adminVerificationRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

// ======================================================
// CREATE EXPRESS APP
// ======================================================

const app = express();

// ======================================================
// PORT
// ======================================================

const PORT = process.env.PORT || 5000;

// ======================================================
// DATABASE CONNECTION
// ======================================================

connectDB();

// ======================================================
// CORS CONFIGURATION
// ======================================================

app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);

// ======================================================
// BODY PARSER
// ======================================================

app.use(
    express.json({
        limit: "8mb",
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "8mb",
    })
);

// STATIC UPLOADS FOLDER
app.use("/uploads", express.static("uploads"));
app.use(express.static("uploads"));

// ======================================================
// API ROUTES
// ======================================================

// ======================================================
// AUTH
// ======================================================

app.use(
    "/api/auth",
    authRoutes
);

// ======================================================
// PARENT PROFILE
// ======================================================
//
// GET /api/profile
// PUT /api/profile
//
// ======================================================

app.use(
    "/api/profile",
    profileRoutes
);

app.use(
    "/api/progress",
    progressRoutes
);
// ======================================================
// CHILDREN
// ======================================================

app.use(
    "/api/children",
    childRoutes
);
app.use(
    "/api/admin/children",
    adminChildRoutes
);

// ======================================================
// THERAPIES
// ======================================================

app.use(
    "/api/therapies",
    therapyRoutes
);

// ======================================================
// THERAPY REQUESTS
// ======================================================

app.use(
    "/api/therapy-requests",
    therapyRequestRoutes
);
app.use(
    "/api/admin",
    adminVerificationRoutes
);

// ======================================================
// ADMIN
// ======================================================

app.use(
    "/api/admin",
    adminRoutes
);

// ======================================================
// PRODUCTS
// ======================================================

app.use(
    "/api/products",
    productRoutes
);

// ======================================================
// CATEGORIES
// ======================================================

app.use(
    "/api/categories",
    categoryRoutes
);

// ======================================================
// CART
// ======================================================

app.use(
    "/api/cart",
    cartRoutes
);

// ======================================================
// ORDERS
// ======================================================

app.use(
    "/api/orders",
    orderRoutes
);

// ======================================================
// AI SCREENINGS
// ======================================================

app.use(
    "/api/screenings",
    screeningRoutes
);

// ======================================================
// AI PRODUCT ADMIN
// ======================================================

app.use(
    "/api/admin/ai-products",
    aiProductRoutes
);

// ======================================================
// THERAPISTS
// ======================================================

app.use(
    "/api/therapists",
    therapistRoutes
);
app.use(
    "/api/therapist",
    therapistRoutes
);

// ======================================================
// DOCTORS
// ======================================================

app.use(
    "/api/doctors",
    doctorRoutes
);
app.use(
    "/api/doctor",
    doctorRoutes
);

// ======================================================
// RECOMMENDATIONS
// ======================================================

app.use(
    "/api/recommendations",
    recommendationRoutes
);

// ======================================================
// APPOINTMENTS
// ======================================================

app.use(
    "/api/appointments",
    appointmentRoutes
);

// ======================================================
// PARENT DASHBOARD STATS
// ======================================================

app.use(
    "/api/dashboard",
    dashboardRoutes
);

// ======================================================
// CAREBRIDGE AI CHATBOT
// ======================================================

app.use(
    "/api/chat",
    chatRoutes
);

// ======================================================
// ROOT API
// ======================================================

app.get(
    "/",
    (req, res) => {
        res.status(200).json({
            success: true,
            message:
                "CareBridge AI API is running",
        });
    }
);

// ======================================================
// HEALTH CHECK
// ======================================================

app.get(
    "/api/health",
    (req, res) => {
        res.status(200).json({
            success: true,

            message:
                "CareBridge AI server is healthy",

            aiProvider:
                "Google Gemini",

            aiModel:
                process.env.GEMINI_MODEL ||
                "gemini-2.5-flash",
        });
    }
);

// ======================================================
// 404 HANDLER
// ======================================================

app.use(
    (req, res) => {
        res.status(404).json({
            success: false,

            message:
                `Route not found: ${req.method} ${req.originalUrl}`,
        });
    }
);

// ======================================================
// GLOBAL ERROR HANDLER
// ======================================================

app.use(
    (err, req, res, next) => {
        console.error(
            "GLOBAL SERVER ERROR:",
            err
        );

        res.status(
            err.status || 500
        ).json({
            success: false,

            message:
                err.message ||
                "Internal server error",
        });
    }
);

// ======================================================
// START SERVER
// ======================================================

app.listen(
    PORT,
    () => {
        console.log(
            `Server running on http://localhost:${PORT}`
        );

        console.log(
            "AI Provider: Google Gemini"
        );

        console.log(
            `AI Model: ${
                process.env.GEMINI_MODEL ||
                "gemini-2.5-flash"
            }`
        );
    }
);