import TherapyRequest from "../models/TherapyRequest.js";

// ======================================================
// GET THERAPIST REQUESTS
// GET /api/therapy-requests/therapist
// ======================================================

export const getTherapistRequests = async (req, res) => {
    try {
        const therapistId = req.user._id || req.user.id;

        const requests = await TherapyRequest.find({
            therapist: therapistId,
        })
            .populate("parent", "name email mobile")
            .populate("therapist", "name email mobile")
            .populate("child")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: requests.length,
            requests,
        });
    } catch (error) {
        console.error("GET THERAPIST REQUESTS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch therapy requests",
            error: error.message,
        });
    }
};

// ======================================================
// GET SINGLE REQUEST
// GET /api/therapy-requests/:id
// ======================================================

export const getTherapyRequestById = async (req, res) => {
    try {
        const request = await TherapyRequest.findById(req.params.id)
            .populate("parent", "name email mobile")
            .populate("therapist", "name email mobile")
            .populate(
                "child",
                "name age gender dateOfBirth developmentArea"
            );

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Therapy request not found",
            });
        }

        res.status(200).json({
            success: true,
            request,
        });
    } catch (error) {
        console.error("GET REQUEST ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch therapy request",
            error: error.message,
        });
    }
};

// ======================================================
// ACCEPT REQUEST
// PUT /api/therapy-requests/:id/accept
// ======================================================

export const acceptTherapyRequest = async (req, res) => {
    try {
        const therapistId = req.user._id || req.user.id;

        const request = await TherapyRequest.findOne({
            _id: req.params.id,
            therapist: therapistId,
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Therapy request not found",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Request is already ${request.status}`,
            });
        }

        request.status = "accepted";
        request.therapistMessage =
            req.body.therapistMessage || "Request accepted.";
        request.acceptedAt = new Date();

        await request.save();

        const updatedRequest = await TherapyRequest.findById(request._id)
            .populate("parent", "name email mobile")
            .populate("therapist", "name email mobile")
            .populate(
                "child",
                "name age gender dateOfBirth developmentArea"
            );

        res.status(200).json({
            success: true,
            message: "Therapy request accepted successfully",
            request: updatedRequest,
        });
    } catch (error) {
        console.error("ACCEPT REQUEST ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to accept therapy request",
            error: error.message,
        });
    }
};

// ======================================================
// REJECT REQUEST
// PUT /api/therapy-requests/:id/reject
// ======================================================

export const rejectTherapyRequest = async (req, res) => {
    try {
        const therapistId = req.user._id || req.user.id;

        const request = await TherapyRequest.findOne({
            _id: req.params.id,
            therapist: therapistId,
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Therapy request not found",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Request is already ${request.status}`,
            });
        }

        request.status = "rejected";
        request.rejectionReason =
            req.body.rejectionReason || "Request rejected.";
        request.rejectedAt = new Date();

        await request.save();

        const updatedRequest = await TherapyRequest.findById(request._id)
            .populate("parent", "name email mobile")
            .populate("therapist", "name email mobile")
            .populate(
                "child",
                "name age gender dateOfBirth developmentArea"
            );

        res.status(200).json({
            success: true,
            message: "Therapy request rejected successfully",
            request: updatedRequest,
        });
    } catch (error) {
        console.error("REJECT REQUEST ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to reject therapy request",
            error: error.message,
        });
    }
};

// ======================================================
// CREATE THERAPY REQUEST
// POST /api/therapy-requests
// ======================================================

export const createTherapyRequest = async (req, res) => {
    try {
        const parentId = req.user._id || req.user.id;

        const {
            therapist,
            child,
            therapyType,
            message,
            preferredDate,
        } = req.body;

        if (!therapist || !child || !therapyType) {
            return res.status(400).json({
                success: false,
                message:
                    "Therapist, child and therapy type are required",
            });
        }

        const request = await TherapyRequest.create({
            parent: parentId,
            therapist,
            child,
            therapyType,
            message: message || "",
            preferredDate: preferredDate || null,
            status: "pending",
        });

        const populatedRequest =
            await TherapyRequest.findById(request._id)
                .populate("parent", "name email mobile")
                .populate("therapist", "name email mobile")
                .populate(
                    "child",
                    "name age gender dateOfBirth developmentArea"
                );

        res.status(201).json({
            success: true,
            message: "Therapy request created successfully",
            request: populatedRequest,
        });
    } catch (error) {
        console.error("CREATE THERAPY REQUEST ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create therapy request",
            error: error.message,
        });
    }
};