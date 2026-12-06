import dotenv from "dotenv";
import bcrypt from "bcryptjs";

import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const seedAdmin = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        const adminEmail = "admin@carebridgeai.com";
        const adminPassword = "Admin@123";

        // Check if admin already exists
        const existingAdmin = await User.findOne({
            email: adminEmail.toLowerCase(),
        });

        if (existingAdmin) {
            console.log("=================================");
            console.log("ADMIN ALREADY EXISTS");
            console.log("Email:", adminEmail);
            console.log("=================================");

            process.exit(0);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        // Create admin
        const admin = await User.create({
            name: "CareBridge Admin",
            email: adminEmail.toLowerCase(),
            password: hashedPassword,
            phone: "9999999999",
            role: "admin",
            language: "en",
            verificationStatus: "verified",
            isActive: true,
        });

        console.log("=================================");
        console.log("ADMIN CREATED SUCCESSFULLY");
        console.log("=================================");
        console.log("Name:", admin.name);
        console.log("Email:", admin.email);
        console.log("Password:", adminPassword);
        console.log("Role:", admin.role);
        console.log("Status:", admin.isActive ? "Active" : "Inactive");
        console.log("=================================");

        process.exit(0);
    } catch (error) {
        console.error("=================================");
        console.error("ADMIN SEED ERROR");
        console.error("=================================");
        console.error(error);
        process.exit(1);
    }
};

seedAdmin();