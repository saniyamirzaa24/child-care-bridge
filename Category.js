import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        icon: {
            type: String,
            default: "",
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        /*
        Google / AI category information
        */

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

const Category =
    mongoose.models.Category ||
    mongoose.model("Category", categorySchema);

export default Category;