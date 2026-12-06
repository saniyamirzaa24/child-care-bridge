import jwt from "jsonwebtoken";

import User from "../models/User.js";


const protect = async (
    req,
    res,
    next
) => {

    try {

        // ==============================================
        // 1. Get Authorization header
        // ==============================================

        const authHeader =
            req.headers.authorization;


        // ==============================================
        // 2. Check Bearer token
        // ==============================================

        if (
            !authHeader ||
            !authHeader.startsWith("Bearer ")
        ) {

            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });

        }


        // ==============================================
        // 3. Extract token
        // ==============================================

        const token =
            authHeader.split(" ")[1];


        // ==============================================
        // 4. Verify JWT
        // ==============================================

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );


        // ==============================================
        // 5. Find user
        // ==============================================

        const user =
            await User
                .findById(decoded.id)
                .select("-password");


        // ==============================================
        // 6. User not found
        // ==============================================

        if (!user) {

            return res.status(401).json({
                success: false,
                message: "User not found",
            });

        }


        // ==============================================
        // 7. Check active account
        // ==============================================

        if (!user.isActive) {

            return res.status(403).json({
                success: false,
                message: "Account is deactivated",
            });

        }


        // ==============================================
        // 8. Attach user to request
        // ==============================================

        req.user = user;


        // ==============================================
        // 9. Continue
        // ==============================================

        next();

    }

    catch (error) {

        console.error(
            "AUTH MIDDLEWARE ERROR:",
            error.message
        );


        return res.status(401).json({
            success: false,
            message: "Invalid or expired token",
        });

    }

};


export default protect;