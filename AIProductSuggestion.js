import mongoose from "mongoose";

const aiProductSuggestionSchema = new mongoose.Schema(
    {
        /*
        ================================================
        SOURCE INFORMATION
        ================================================
        */

        source: {
            type: String,
            default: "AI Product Finder",
            trim: true,
        },

        supplierName: {
            type: String,
            default: "AI Supplier Catalog",
            trim: true,
        },

        supplierProductId: {
            type: String,
            default: "",
            trim: true,
        },

        supplierUrl: {
            type: String,
            default: "",
            trim: true,
        },

        /*
        ================================================
        PRODUCT INFORMATION
        ================================================
        */

        name: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            default: "",
        },

        images: {
            type: [String],
            default: [],
        },

        videoUrl: {
            type: String,
            default: "",
        },

        /*
        ================================================
        CATEGORY
        ================================================
        */

        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        condition: {
            type: String,
            required: true,
            trim: true,
        },

        diseaseTags: {
            type: [String],
            default: [],
        },

        /*
        ================================================
        PRODUCT DETAILS
        ================================================
        */

        material: {
            type: String,
            default: "",
        },

        ageRecommendation: {
            type: String,
            default: "",
        },

        specifications: {
            type: [String],
            default: [],
        },

        benefits: {
            type: [String],
            default: [],
        },

        safetyGuide: {
            type: String,
            default: "",
        },

        cleaningGuide: {
            type: String,
            default: "",
        },

        voiceGuide: {
            type: String,
            default: "",
        },

        languageGuides: {
            type: [String],
            default: [],
        },

        /*
        ================================================
        SUPPLIER DATA
        ================================================
        */

        supplierPrice: {
            type: Number,
            default: 0,
            min: 0,
        },

        suggestedSellingPrice: {
            type: Number,
            default: 0,
            min: 0,
        },

        suggestedProfitMargin: {
            type: Number,
            default: 0,
        },

        shippingInfo: {
            type: String,
            default: "",
        },

        supplierRating: {
            type: Number,
            default: 0,
        },

        supplierReviewCount: {
            type: Number,
            default: 0,
        },

        /*
        ================================================
        AI ANALYSIS
        ================================================
        */

        aiAnalysis: {
            summary: {
                type: String,
                default: "",
            },

            whoMayBenefit: {
                type: [String],
                default: [],
            },

            recommendedAge: {
                type: String,
                default: "",
            },

            safetyAssessment: {
                type: String,
                default: "",
            },

            keywords: {
                type: [String],
                default: [],
            },

            confidenceScore: {
                type: Number,
                default: 0,
                min: 0,
                max: 100,
            },
        },

        /*
        ================================================
        DUPLICATE DETECTION
        ================================================
        */

        duplicateCheck: {
            isDuplicate: {
                type: Boolean,
                default: false,
            },

            duplicateProductId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                default: null,
            },

            reason: {
                type: String,
                default: "",
            },
        },

        /*
        ================================================
        ADMIN REVIEW
        ================================================
        */

        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
            ],
            default: "pending",
        },

        adminNotes: {
            type: String,
            default: "",
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        reviewedAt: {
            type: Date,
            default: null,
        },

        /*
        ================================================
        CREATED PRODUCT
        ================================================
        */

        approvedProduct: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

aiProductSuggestionSchema.index({
    name: "text",
    description: "text",
});

aiProductSuggestionSchema.index({
    status: 1,
});

aiProductSuggestionSchema.index({
    condition: 1,
});

const AIProductSuggestion =
    mongoose.model(
        "AIProductSuggestion",
        aiProductSuggestionSchema
    );

export default AIProductSuggestion;