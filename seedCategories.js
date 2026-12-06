import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "./config/db.js";
import Category from "./models/Category.js";

dotenv.config();

const categories = [
    {
        name: "Speech Therapy",
        slug: "speech-therapy",
        description:
            "Products supporting speech, language and communication activities.",
        icon: "speech",
    },

    {
        name: "Autism Support",
        slug: "autism-support",
        description:
            "Educational and sensory support products for structured activities.",
        icon: "autism",
    },

    {
        name: "Motor Skills",
        slug: "motor-skills",
        description:
            "Products supporting fine and gross motor activities.",
        icon: "motor",
    },

    {
        name: "Sensory Development",
        slug: "sensory-development",
        description:
            "Products for sensory exploration and sensory activities.",
        icon: "sensory",
    },

    {
        name: "Cognitive Development",
        slug: "cognitive-development",
        description:
            "Learning products supporting memory, attention and problem solving.",
        icon: "cognitive",
    },

    {
        name: "ADHD Support",
        slug: "adhd-support",
        description:
            "Structured educational products supporting focus and learning.",
        icon: "adhd",
    },

    {
        name: "Physical Therapy",
        slug: "physical-therapy",
        description:
            "Support products that can be incorporated into physical therapy activities.",
        icon: "physical",
    },

    {
        name: "Learning & Education",
        slug: "learning-education",
        description:
            "Early learning and educational development products.",
        icon: "learning",
    },
];

const seedCategories = async () => {
    try {
        await connectDB();

        await Category.deleteMany({});

        await Category.insertMany(
            categories
        );

        console.log(
            "================================="
        );

        console.log(
            "Categories seeded successfully"
        );

        console.log(
            `Total categories: ${categories.length}`
        );

        console.log(
            "================================="
        );

        await mongoose.connection.close();

        process.exit(0);
    } catch (error) {
        console.error(
            "CATEGORY SEED ERROR:",
            error
        );

        process.exit(1);
    }
};

seedCategories();