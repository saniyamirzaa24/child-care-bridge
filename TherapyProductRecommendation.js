import mongoose from "mongoose";

const therapyProductRecommendationSchema = new mongoose.Schema(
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
        parent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        therapyPlan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TherapyPlan",
            default: null,
        },
        clinicalReason: {
            type: String,
            required: true,
            trim: true,
        },
        usageInstructions: {
            type: String,
            default: "",
            trim: true,
        },
        priority: {
            type: String,
            enum: ["High", "Medium", "Low", "Optional"],
            default: "Medium",
        },
        recommendedDate: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

therapyProductRecommendationSchema.index({ therapist: 1, child: 1 });

const TherapyProductRecommendation =
    mongoose.models.TherapyProductRecommendation ||
    mongoose.model("TherapyProductRecommendation", therapyProductRecommendationSchema);

export default TherapyProductRecommendation;
