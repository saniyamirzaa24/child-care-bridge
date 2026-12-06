import mongoose from "mongoose";

const therapySchema = new mongoose.Schema(
    {
        therapist: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Speech & Language",
                "Occupational",
                "Physical",
                "Sensory Integration",
                "Behavioral",
                "Cognitive Development",
                "Social Skills",
                "Developmental",
                "Feeding",
                "Learning Support",
            ],
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        duration: {
            type: Number,
            required: true,
            min: 15,
        },

        fee: {
            type: Number,
            required: true,
            min: 0,
        },

        ageGroup: {
            type: String,
            required: true,
        },

        mode: {
            type: String,
            enum: ["Online", "In-Person", "Both"],
            default: "Both",
        },

        experienceRequired: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },

        adminComment: {
            type: String,
            default: "",
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        approvedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

therapySchema.index({
    therapist: 1,
    status: 1,
});

therapySchema.index({
    category: 1,
    status: 1,
});

const Therapy = mongoose.model("Therapy", therapySchema);

export default Therapy;