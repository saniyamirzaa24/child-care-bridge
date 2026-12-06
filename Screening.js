import mongoose from "mongoose";

const screeningSchema = new mongoose.Schema(
    {
        parent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        child: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Child",
            required: true,
            index: true,
        },

        childSnapshot: {
            name: String,
            age: Number,
            gender: String,
        },

        questionnaire: {
            speech: {
                type: String,
                default: "",
            },

            walking: {
                type: String,
                default: "",
            },

            socialInteraction: {
                type: String,
                default: "",
            },

            eyeContact: {
                type: String,
                default: "",
            },

            learning: {
                type: String,
                default: "",
            },

            behavior: {
                type: String,
                default: "",
            },

            fineMotor: {
                type: String,
                default: "",
            },

            grossMotor: {
                type: String,
                default: "",
            },

            sensory: {
                type: String,
                default: "",
            },
        },

        media: {
            imageData: {
                type: String,
                default: null,
            },

            imageName: {
                type: String,
                default: null,
            },
        },

        aiResult: {
            summary: {
                type: String,
                default: "",
            },

            overallLevel: {
                type: String,
                enum: [
                    "LOW_CONCERN",
                    "AREAS_TO_MONITOR",
                    "FURTHER_SUPPORT",
                ],
                default: "AREAS_TO_MONITOR",
            },

            concerns: [
                {
                    area: String,
                    level: String,
                    explanation: String,
                },
            ],

            strengths: [
                String,
            ],

            homeActivities: [
                {
                    title: String,
                    description: String,
                    area: String,
                },
            ],

            professionalTypes: [
                String,
            ],

            productCategories: [
                String,
            ],

            parentGuidance: [
                String,
            ],

            urgentAdvice: {
                type: String,
                default: "",
            },

            disclaimer: {
                type: String,
                default:
                    "This screening is educational only and is not a medical diagnosis.",
            },
        },

        aiModel: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            enum: ["completed", "failed"],
            default: "completed",
        },
    },
    {
        timestamps: true,
    }
);

const Screening = mongoose.model("Screening", screeningSchema);

export default Screening;