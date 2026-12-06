import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
        },

        phone: {
            type: String,
            default: "",
        },

        profileImage: {
            type: String,
            default: "",
        },

        qualification: {
            type: String,
            default: "",
        },

        specialization: {
            type: String,
            required: true,
        },

        experience: {
            type: Number,
            default: 0,
        },

        consultationFee: {
            type: Number,
            default: 0,
        },

        languages: {
            type: [String],
            default: ["English"],
        },

        hospital: {
            type: String,
            default: "",
        },

        clinic: {
            type: String,
            default: "",
        },

        bio: {
            type: String,
            default: "",
        },

        location: {
            city: {
                type: String,
                default: "",
            },

            state: {
                type: String,
                default: "",
            },

            address: {
                type: String,
                default: "",
            },
        },

        consultationModes: {
            type: [String],
            default: ["Offline"],
        },

        availability: {
            type: [
                {
                    day: String,
                    startTime: String,
                    endTime: String,
                },
            ],
            default: [],
        },

        rating: {
            type: Number,
            default: 0,
        },

        totalReviews: {
            type: Number,
            default: 0,
        },

        registrationNumber: {
            type: String,
            default: "",
            trim: true,
        },

        verificationDocument: {
            type: String,
            default: "",
            trim: true,
        },

        verificationStatus: {
            type: String,
            enum: ["pending", "verified", "rejected"],
            default: "pending",
        },

        rejectionReason: {
            type: String,
            default: "",
            trim: true,
        },

        isApproved: {
            type: Boolean,
            default: false,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model(
    "Doctor",
    doctorSchema
);