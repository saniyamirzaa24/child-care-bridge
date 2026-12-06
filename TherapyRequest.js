import mongoose from "mongoose";

const therapyRequestSchema = new mongoose.Schema(
    {
        parent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        therapist: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        child: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Child",
            required: true,
        },

        therapyType: {
            type: String,
            required: true,
            trim: true,
        },

        message: {
            type: String,
            default: "",
            trim: true,
        },

        preferredDate: {
            type: Date,
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "rejected",
                "completed",
                "cancelled",
            ],
            default: "pending",
        },

        therapistMessage: {
            type: String,
            default: "",
            trim: true,
        },

        rejectionReason: {
            type: String,
            default: "",
            trim: true,
        },

        acceptedAt: {
            type: Date,
        },

        rejectedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

const TherapyRequest = mongoose.model(
    "TherapyRequest",
    therapyRequestSchema
);

export default TherapyRequest;