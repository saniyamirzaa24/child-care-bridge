import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        status: {
            type: String,
            enum: ["achieved", "in-progress", "not-started"],
            default: "in-progress",
        },

        date: {
            type: Date,
            default: null,
        },
    },
    {
        _id: true,
    }
);

const progressSchema = new mongoose.Schema(
    {
        child: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Child",
            required: true,
            index: true,
        },

        category: {
            type: String,
            enum: [
                "speech",
                "communication",
                "fineMotor",
                "grossMotor",
                "social",
                "cognitive",
                "dailyLiving",
                "sensory",
            ],
            required: true,
        },

        score: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },

        previousScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },

        activitiesCompleted: {
            type: Number,
            min: 0,
            default: 0,
        },

        notes: {
            type: String,
            trim: true,
            default: "",
        },

        milestones: {
            type: [milestoneSchema],
            default: [],
        },

        recordedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

progressSchema.index({
    child: 1,
    category: 1,
    recordedAt: -1,
});

const Progress = mongoose.model("Progress", progressSchema);

export default Progress;