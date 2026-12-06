// ======================================================
// ADMIN MIDDLEWARE
// ======================================================
//
// This middleware runs AFTER authMiddleware.
//
// authMiddleware verifies the JWT and loads the user
// from MongoDB into req.user.
//
// This middleware checks whether that user is an admin.
// ======================================================

const adminMiddleware = (req, res, next) => {
    try {
        console.log("=================================");
        console.log("ADMIN MIDDLEWARE");
        console.log("User ID:", req.user?._id);
        console.log("User Email:", req.user?.email);
        console.log("User Role:", req.user?.role);
        console.log("User Active:", req.user?.isActive);
        console.log("=================================");

        // ==================================================
        // CHECK USER
        // ==================================================

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        // ==================================================
        // CHECK ADMIN ROLE
        // ==================================================

        if (req.user.role !== "admin") {
            console.log(
                "ADMIN ACCESS DENIED. ROLE RECEIVED:",
                req.user.role
            );

            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        // ==================================================
        // ADMIN ACCESS GRANTED
        // ==================================================

        console.log(
            "ADMIN ACCESS GRANTED"
        );

        next();

    } catch (error) {
        console.error(
            "ADMIN MIDDLEWARE ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Authorization failed",
        });
    }
};

export default adminMiddleware;