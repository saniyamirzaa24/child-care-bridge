import Progress from "../models/Progress.js";
import Child from "../models/Child.js";
import {
    generateProgressSummary,
} from "../services/geminiService.js";

// ======================================================
// HELPER - CHECK CHILD OWNERSHIP
// ======================================================

const getOwnedChild = async (childId, userId) => {
    return await Child.findOne({
        _id: childId,
        parent: userId,
    });
};

// ======================================================
// GET ALL PROGRESS FOR LOGGED-IN PARENT
// GET /api/progress
// ======================================================

export const getParentProgress = async (req, res) => {
    try {
        const children = await Child.find({
            parent: req.user._id,
        }).select("_id name dob gender profileImage");

        const childIds = children.map(
            (child) => child._id
        );

        const progress = await Progress.find({
            child: { $in: childIds },
        })
            .populate(
                "child",
                "name dob gender profileImage"
            )
            .sort({
                recordedAt: -1,
            });

        return res.status(200).json({
            success: true,
            progress,
            children,
        });
    } catch (error) {
        console.error(
            "GET PARENT PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to load progress.",
        });
    }
};

// ======================================================
// GET PROGRESS FOR ONE CHILD
// GET /api/progress/child/:childId
// ======================================================

export const getChildProgress = async (req, res) => {
    try {
        const { childId } = req.params;

        const child = await getOwnedChild(
            childId,
            req.user._id
        );

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child not found or access denied.",
            });
        }

        const progress = await Progress.find({
            child: childId,
        }).sort({
            recordedAt: -1,
        });

        return res.status(200).json({
            success: true,
            child,
            progress,
        });
    } catch (error) {
        console.error(
            "GET CHILD PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to load child progress.",
        });
    }
};

// ======================================================
// CREATE PROGRESS
// POST /api/progress
// ======================================================

export const createProgress = async (req, res) => {
    try {
        const {
            childId,
            category,
            score,
            activitiesCompleted,
            notes,
            milestones,
        } = req.body;

        if (
            !childId ||
            !category ||
            score === undefined
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Child, category and score are required.",
            });
        }

        const child = await getOwnedChild(
            childId,
            req.user._id
        );

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child not found or access denied.",
            });
        }

        // Find previous record for this category.
        const previous = await Progress.findOne({
            child: childId,
            category,
        }).sort({
            recordedAt: -1,
        });

        const progress = await Progress.create({
            child: childId,
            category,
            score: Number(score),
            previousScore: previous
                ? previous.score
                : 0,
            activitiesCompleted:
                Number(activitiesCompleted) || 0,
            notes: notes || "",
            milestones: Array.isArray(milestones)
                ? milestones
                : [],
        });

        return res.status(201).json({
            success: true,
            message: "Progress saved successfully.",
            progress,
        });
    } catch (error) {
        console.error(
            "CREATE PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to save progress.",
        });
    }
};

// ======================================================
// UPDATE PROGRESS
// PUT /api/progress/:id
// ======================================================

export const updateProgress = async (req, res) => {
    try {
        const { id } = req.params;

        const progress =
            await Progress.findById(id);

        if (!progress) {
            return res.status(404).json({
                success: false,
                message: "Progress record not found.",
            });
        }

        const child = await getOwnedChild(
            progress.child,
            req.user._id
        );

        if (!child) {
            return res.status(403).json({
                success: false,
                message: "Access denied.",
            });
        }

        const {
            score,
            activitiesCompleted,
            notes,
            milestones,
        } = req.body;

        if (score !== undefined) {
            progress.score = Number(score);
        }

        if (
            activitiesCompleted !== undefined
        ) {
            progress.activitiesCompleted =
                Number(activitiesCompleted);
        }

        if (notes !== undefined) {
            progress.notes = notes;
        }

        if (Array.isArray(milestones)) {
            progress.milestones = milestones;
        }

        await progress.save();

        return res.status(200).json({
            success: true,
            message: "Progress updated successfully.",
            progress,
        });
    } catch (error) {
        console.error(
            "UPDATE PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update progress.",
        });
    }
};

// ======================================================
// DELETE PROGRESS
// DELETE /api/progress/:id
// ======================================================

export const deleteProgress = async (req, res) => {
    try {
        const { id } = req.params;

        const progress =
            await Progress.findById(id);

        if (!progress) {
            return res.status(404).json({
                success: false,
                message: "Progress record not found.",
            });
        }

        const child = await getOwnedChild(
            progress.child,
            req.user._id
        );

        if (!child) {
            return res.status(403).json({
                success: false,
                message: "Access denied.",
            });
        }

        await Progress.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Progress deleted successfully.",
        });
    } catch (error) {
        console.error(
            "DELETE PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to delete progress.",
        });
    }
};

// ======================================================
// GEMINI AI PROGRESS ANALYSIS
// POST /api/progress/ai-summary/:childId
// ======================================================

export const getAIProgressSummary = async (
    req,
    res
) => {
    try {
        const { childId } = req.params;

        const child = await getOwnedChild(
            childId,
            req.user._id
        );

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child not found or access denied.",
            });
        }

        const progress = await Progress.find({
            child: childId,
        }).sort({
            recordedAt: -1,
        });

        if (!progress.length) {
            return res.status(400).json({
                success: false,
                message:
                    "Please add some progress records before using the AI summary.",
            });
        }

        const aiResult =
            await generateProgressSummary({
                child,
                progress,
            });

        return res.status(200).json({
            success: true,
            aiResult,
        });
    } catch (error) {
        console.error(
            "AI PROGRESS SUMMARY ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Failed to generate AI progress summary.",
        });
    }
};