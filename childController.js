import mongoose from "mongoose";
import Child from "../models/Child.js";


// ==========================================
// CREATE CHILD
// POST /api/children
// ==========================================

export const createChild = async (req, res) => {
    try {
        const {
            name,
            dob,
            gender,
            height,
            weight,
            bloodGroup,
            allergies,
            medicalHistory,
            therapyHistory,
            milestones,
            emergencyContact,
            profileImage,
        } = req.body;

        // Validate required fields
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Child name is required.",
            });
        }

        if (!dob) {
            return res.status(400).json({
                success: false,
                message: "Date of birth is required.",
            });
        }

        if (!gender) {
            return res.status(400).json({
                success: false,
                message: "Gender is required.",
            });
        }

        const child = await Child.create({
            parent: req.user._id,

            name: name.trim(),

            dob,

            gender,

            height:
                height !== "" &&
                height !== undefined
                    ? Number(height)
                    : null,

            weight:
                weight !== "" &&
                weight !== undefined
                    ? Number(weight)
                    : null,

            bloodGroup: bloodGroup || "",

            allergies: Array.isArray(allergies)
                ? allergies
                : [],

            medicalHistory:
                Array.isArray(medicalHistory)
                    ? medicalHistory
                    : [],

            therapyHistory:
                Array.isArray(therapyHistory)
                    ? therapyHistory
                    : [],

            milestones:
                Array.isArray(milestones)
                    ? milestones
                    : [],

            emergencyContact:
                emergencyContact || {},

            profileImage:
                profileImage || null,
        });

        return res.status(201).json({
            success: true,
            message: "Child profile created successfully.",
            child,
        });

    } catch (error) {
        console.error(
            "Create child error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to create child profile.",
            error: error.message,
        });
    }
};


// ==========================================
// GET ALL CHILDREN OF LOGGED-IN PARENT
// GET /api/children
// ==========================================

export const getMyChildren = async (req, res) => {
    try {
        const isAdmin = req.user?.role === "admin";
        const query = isAdmin && !req.query.parentId
            ? {}
            : { parent: req.query.parentId || req.user._id };

        const children = await Child.find(query).sort({
            createdAt: -1,
        });

        return res.status(200).json({
            success: true,
            count: children.length,
            children,
        });

    } catch (error) {
        console.error(
            "Get children error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch children.",
            error: error.message,
        });
    }
};


// ==========================================
// GET SINGLE CHILD
// GET /api/children/:id
// ==========================================

export const getChildById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        const child = await Child.findOne({
            _id: id,
            parent: req.user._id,
        });

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child profile not found.",
            });
        }

        return res.status(200).json({
            success: true,
            child,
        });

    } catch (error) {
        console.error(
            "Get child error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch child profile.",
            error: error.message,
        });
    }
};


// ==========================================
// UPDATE CHILD
// PUT /api/children/:id
// ==========================================

export const updateChild = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        const child = await Child.findOne({
            _id: id,
            parent: req.user._id,
        });

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child profile not found.",
            });
        }

        const {
            name,
            dob,
            gender,
            height,
            weight,
            bloodGroup,
            allergies,
            medicalHistory,
            therapyHistory,
            milestones,
            emergencyContact,
            profileImage,
        } = req.body;

        if (name !== undefined) {
            child.name = name.trim();
        }

        if (dob !== undefined) {
            child.dob = dob;
        }

        if (gender !== undefined) {
            child.gender = gender;
        }

        if (height !== undefined) {
            child.height =
                height === ""
                    ? null
                    : Number(height);
        }

        if (weight !== undefined) {
            child.weight =
                weight === ""
                    ? null
                    : Number(weight);
        }

        if (bloodGroup !== undefined) {
            child.bloodGroup = bloodGroup;
        }

        if (allergies !== undefined) {
            child.allergies =
                Array.isArray(allergies)
                    ? allergies
                    : [];
        }

        if (medicalHistory !== undefined) {
            child.medicalHistory =
                Array.isArray(medicalHistory)
                    ? medicalHistory
                    : [];
        }

        if (therapyHistory !== undefined) {
            child.therapyHistory =
                Array.isArray(therapyHistory)
                    ? therapyHistory
                    : [];
        }

        if (milestones !== undefined) {
            child.milestones =
                Array.isArray(milestones)
                    ? milestones
                    : [];
        }

        if (emergencyContact !== undefined) {
            child.emergencyContact =
                emergencyContact;
        }

        if (profileImage !== undefined) {
            child.profileImage =
                profileImage;
        }

        await child.save();

        return res.status(200).json({
            success: true,
            message: "Child profile updated successfully.",
            child,
        });

    } catch (error) {
        console.error(
            "Update child error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update child profile.",
            error: error.message,
        });
    }
};


// ==========================================
// DELETE CHILD
// DELETE /api/children/:id
// ==========================================

export const deleteChild = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        const child = await Child.findOneAndDelete({
            _id: id,
            parent: req.user._id,
        });

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child profile not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Child profile deleted successfully.",
        });

    } catch (error) {
        console.error(
            "Delete child error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to delete child profile.",
            error: error.message,
        });
    }
};

// ==========================================
// UPLOAD CHILD PHOTO
// POST /api/children/:id/photo
// ==========================================

export const uploadChildPhoto = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No photo file provided.",
            });
        }

        const child = await Child.findOne({
            _id: id,
            parent: req.user._id,
        });

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child profile not found.",
            });
        }

        const filePath = `/uploads/${req.file.filename}`;
        child.profileImage = filePath;
        await child.save();

        return res.status(200).json({
            success: true,
            message: "Child photo uploaded successfully.",
            profileImage: filePath,
            child,
        });
    } catch (error) {
        console.error("Upload child photo error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload child photo.",
            error: error.message,
        });
    }
};