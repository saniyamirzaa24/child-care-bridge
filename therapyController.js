import Therapy from "../models/Therapy.js";
import User from "../models/User.js";

// ======================================================
// CREATE THERAPY
// Therapist creates a therapy service
// ======================================================

export const createTherapy = async (req, res) => {
    try {
        const therapist = await User.findById(req.user.id);

        if (!therapist) {
            return res.status(404).json({
                message: "Therapist not found",
            });
        }

        if (therapist.role !== "therapist") {
            return res.status(403).json({
                message: "Only therapists can create therapies",
            });
        }

        if (therapist.verificationStatus !== "verified") {
            return res.status(403).json({
                message:
                    "Your therapist account must be approved by admin first",
            });
        }

        const therapy = await Therapy.create({
            therapist: req.user.id,
            name: req.body.name,
            category: req.body.category,
            description: req.body.description,
            duration: req.body.duration,
            fee: req.body.fee,
            ageGroup: req.body.ageGroup,
            mode: req.body.mode,
            experienceRequired: req.body.experienceRequired,
            status: "pending",
        });

        res.status(201).json({
            success: true,
            message:
                "Therapy created successfully and sent to admin for approval",
            therapy,
        });
    } catch (error) {
        console.error("CREATE THERAPY ERROR:", error);

        res.status(500).json({
            message: "Failed to create therapy",
            error: error.message,
        });
    }
};

// ======================================================
// GET MY THERAPIES
// ======================================================

export const getMyTherapies = async (req, res) => {
    try {
        const therapies = await Therapy.find({
            therapist: req.user.id,
        }).sort({ createdAt: -1 });

        res.json({
            success: true,
            therapies,
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch therapies",
            error: error.message,
        });
    }
};

// ======================================================
// GET APPROVED THERAPIES
// Public / Parent
// ======================================================

export const getApprovedTherapies = async (req, res) => {
    try {
        const therapies = await Therapy.find({
            status: "approved",
        })
            .populate(
                "therapist",
                "name email phone specialization experience languages"
            )
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            therapies,
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch approved therapies",
            error: error.message,
        });
    }
};

// ======================================================
// GET SINGLE THERAPY
// ======================================================

export const getTherapyById = async (req, res) => {
    try {
        const therapy = await Therapy.findById(req.params.id).populate(
            "therapist",
            "name email phone specialization experience languages"
        );

        if (!therapy) {
            return res.status(404).json({
                message: "Therapy not found",
            });
        }

        res.json({
            success: true,
            therapy,
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch therapy",
            error: error.message,
        });
    }
};

// ======================================================
// UPDATE THERAPY
// ======================================================

export const updateTherapy = async (req, res) => {
    try {
        const therapy = await Therapy.findOne({
            _id: req.params.id,
            therapist: req.user.id,
        });

        if (!therapy) {
            return res.status(404).json({
                message: "Therapy not found",
            });
        }

        therapy.name = req.body.name ?? therapy.name;
        therapy.category = req.body.category ?? therapy.category;
        therapy.description =
            req.body.description ?? therapy.description;
        therapy.duration = req.body.duration ?? therapy.duration;
        therapy.fee = req.body.fee ?? therapy.fee;
        therapy.ageGroup = req.body.ageGroup ?? therapy.ageGroup;
        therapy.mode = req.body.mode ?? therapy.mode;
        therapy.experienceRequired =
            req.body.experienceRequired ??
            therapy.experienceRequired;

        // Any modification requires admin approval again.
        therapy.status = "pending";
        therapy.adminComment = "";
        therapy.approvedBy = null;
        therapy.approvedAt = null;

        await therapy.save();

        res.json({
            success: true,
            message:
                "Therapy updated and sent to admin for approval again",
            therapy,
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to update therapy",
            error: error.message,
        });
    }
};

// ======================================================
// DELETE THERAPY
// ======================================================

export const deleteTherapy = async (req, res) => {
    try {
        const therapy = await Therapy.findOne({
            _id: req.params.id,
            therapist: req.user.id,
        });

        if (!therapy) {
            return res.status(404).json({
                message: "Therapy not found",
            });
        }

        await therapy.deleteOne();

        res.json({
            success: true,
            message: "Therapy deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete therapy",
            error: error.message,
        });
    }
};