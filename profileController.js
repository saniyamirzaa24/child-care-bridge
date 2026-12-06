import User from "../models/User.js";

// ======================================================
// GET MY PROFILE
// ======================================================
//
// GET /api/profile
//
// Returns the profile of the currently authenticated user.
//
// req.user is populated by protect middleware.
//
// ======================================================

export const getMyProfile = async (
    req,
    res
) => {
    try {

        // ------------------------------------------------
        // FIND CURRENT USER
        // ------------------------------------------------

        const user = await User
            .findById(req.user._id)
            .select("-password");

        // ------------------------------------------------
        // USER NOT FOUND
        // ------------------------------------------------

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // ------------------------------------------------
        // SUCCESS RESPONSE
        // ------------------------------------------------

        return res.status(200).json({
            success: true,
            user,
        });

    } catch (error) {

        console.error(
            "GET PROFILE ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Failed to load profile",
        });
    }
};

// ======================================================
// UPDATE MY PROFILE
// ======================================================
//
// PUT /api/profile
//
// Allowed fields:
//
// - name
// - phone
// - language
//
// Password is intentionally NOT updated here.
//
// ======================================================

export const updateMyProfile = async (
    req,
    res
) => {
    try {

        // ------------------------------------------------
        // GET DATA FROM REQUEST
        // ------------------------------------------------

        const {
            name,
            phone,
            language,
            profileImage,
        } = req.body;

        // ------------------------------------------------
        // VALIDATE NAME
        // ------------------------------------------------

        if (
            !name ||
            !name.trim()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Name is required",
            });
        }

        // ------------------------------------------------
        // VALIDATE PHONE
        // ------------------------------------------------

        if (
            !phone ||
            !phone.trim()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Phone number is required",
            });
        }

        // ------------------------------------------------
        // VALIDATE LANGUAGE
        // ------------------------------------------------

        const allowedLanguages = [
            "en",
            "hi",
            "gu",
        ];

        if (
            language &&
            !allowedLanguages.includes(
                language
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid language selected",
            });
        }

        // ------------------------------------------------
        // FIND USER
        // ------------------------------------------------

        const user = await User.findById(
            req.user._id
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "User not found",
            });
        }

        // ------------------------------------------------
        // UPDATE PROFILE FIELDS
        // ------------------------------------------------

        user.name =
            name.trim();

        user.phone =
            phone.trim();

        if (language) {
            user.language =
                language;
        }

        if (profileImage !== undefined) {
            user.profileImage = profileImage;
        }

        // ------------------------------------------------
        // SAVE USER
        // ------------------------------------------------

        await user.save();

        // ------------------------------------------------
        // REMOVE PASSWORD FROM RESPONSE
        // ------------------------------------------------

        const safeUser =
            await User
                .findById(user._id)
                .select("-password");

        // ------------------------------------------------
        // SUCCESS RESPONSE
        // ------------------------------------------------

        return res.status(200).json({
            success: true,

            message:
                "Profile updated successfully",

            user: safeUser,
        });

    } catch (error) {

        console.error(
            "UPDATE PROFILE ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Failed to update profile",
        });
    }
};

// ======================================================
// UPLOAD PROFILE PHOTO
// ======================================================
//
// POST /api/profile/photo
//
export const uploadProfilePhoto = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No photo file provided.",
            });
        }

        const filePath = `/uploads/${req.file.filename}`;
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        user.profileImage = filePath;
        await user.save();

        const safeUser = await User.findById(user._id).select("-password");

        return res.status(200).json({
            success: true,
            message: "Profile photo uploaded successfully.",
            profileImage: filePath,
            user: safeUser,
        });
    } catch (error) {
        console.error("UPLOAD PROFILE PHOTO ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload profile photo.",
            error: error.message,
        });
    }
};