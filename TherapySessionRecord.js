import mongoose from "mongoose";

const therapySessionRecordSchema = new mongoose.Schema(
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
        appointment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            default: null,
        },
        therapyPlan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TherapyPlan",
            default: null,
        },
        sessionDate: {
            type: Date,
            default: Date.now,
            required: true,
        },
        durationMinutes: {
            type: Number,
            default: 45,
        },
        sessionType: {
            type: String,
            default: "Speech & Communication",
            trim: true,
        },
        mode: {
            type: String,
            enum: ["Online", "Offline"],
            default: "Offline",
        },
        activitiesPerformed: {
            type: [String],
            default: [],
        },
        observations: {
            type: String,
            default: "",
            trim: true,
        },
        childEngagement: {
            type: String,
            enum: ["Excellent", "Good", "Moderate", "Needs Encouragement", "Distracted"],
            default: "Good",
        },
        progressNotes: {
            type: String,
            default: "",
            trim: true,
        },
        homeExerciseAssigned: {
            type: String,
            default: "",
            trim: true,
        },
        parentFeedback: {
            type: String,
            default: "",
            trim: true,
        },
        nextSessionGoal: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

therapySessionRecordSchema.index({ therapist: 1, child: 1, sessionDate: -1 });

const TherapySessionRecord =
    mongoose.models.TherapySessionRecord ||
    mongoose.model("TherapySessionRecord", therapySessionRecordSchema);

export default TherapySessionRecord;
