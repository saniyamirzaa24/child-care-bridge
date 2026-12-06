import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            default: "",
        },

        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        diseaseTags: {
            type: [String],
            default: [],
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        originalPrice: {
            type: Number,
            min: 0,
        },

        stock: {
            type: Number,
            min: 0,
            default: 0,
        },

        images: {
            type: [String],
            default: [],
        },

        videoUrl: {
            type: String,
            default: "",
        },

        ageRecommendation: {
            type: String,
            default: "",
        },

        material: {
            type: String,
            default: "",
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

        qrCode: {
            type: String,
            unique: true,
            sparse: true,
        },

        ratingAvg: {
            type: Number,
            default: 0,
        },

        reviewCount: {
            type: Number,
            default: 0,
        },

        isFeatured: {
            type: Boolean,
            default: false,
        },

        /*
        ==================================================
        ADMIN APPROVAL
        ==================================================
        */

        isPublished: {
            type: Boolean,
            default: false,
            index: true,
        },

        /*
        ==================================================
        SOURCE / AI / SUPPLIER
        ==================================================
        */

        supplierName: {
            type: String,
            default: "",
        },

        sourceSuggestion: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AIProductSuggestion",
        },

        source: {
            type: String,
            enum: [
                "admin",
                "ai",
                "alibaba",
                "other",
            ],
            default: "admin",
        },

        googleProductCategory: {
            id: {
                type: String,
                default: "",
            },

            name: {
                type: String,
                default: "",
            },

            path: {
                type: String,
                default: "",
            },
        },
    },
    {
        timestamps: true,
    }
);

/*
=========================================================
TEXT SEARCH
=========================================================
*/

productSchema.index({
    name: "text",
    description: "text",
});

/*
=========================================================
DISEASE TAG
=========================================================
*/

productSchema.index({
    diseaseTags: 1,
});

/*
=========================================================
CATEGORY
=========================================================
*/

productSchema.index({
    category: 1,
});

/*
=========================================================
MODEL
=========================================================
*/

const Product =
    mongoose.models.Product ||
    mongoose.model("Product", productSchema);

export default Product;