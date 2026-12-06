import mongoose from "mongoose";

const therapyPlanSchema = new mongoose.Schema(
    {
        therapist: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true,
        },

        child: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Child",
            required: true,
            index: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
        },

        therapyType: {
            type: String,
            required: true,
            default: "Speech & Communication",
            trim: true,
        },

        domain: {
            type: String,
            required: true,
            default: "Communication & Language",
            trim: true,
        },

        baselineObservations: {
            type: String,
            default: "",
            trim: true,
        },

        shortTermGoals: {
            type: [String],
            default: [],
        },

        longTermGoals: {
            type: [String],
            default: [],
        },

        recommendedActivities: {
            type: [String],
            default: [],
        },

        homePracticeInstructions: {
            type: String,
            default: "",
            trim: true,
        },

        parentGuidance: {
            type: String,
            default: "",
            trim: true,
        },

        sessionFrequency: {
            type: String,
            default: "2 sessions / week",
            trim: true,
        },

        sessionDuration: {
            type: Number,
            default: 45,
        },

        startDate: {
            type: Date,
            default: Date.now,
        },

        targetReviewDate: {
            type: Date,
        },

        status: {
            type: String,
            enum: ["active", "completed", "paused", "draft"],
            default: "active",
        },

        progressNotes: [
            {
                date: { type: Date, default: Date.now },
                note: { type: String, required: true },
                updatedBy: { type: String, default: "Therapist" },
            },
        ],
    },
    {
        timestamps: true,
    }
);

therapyPlanSchema.index({ therapist: 1, child: 1 });

const TherapyPlan =
    mongoose.models.TherapyPlan ||
    mongoose.model("TherapyPlan", therapyPlanSchema);

export default TherapyPlan;
