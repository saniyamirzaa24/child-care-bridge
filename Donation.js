import mongoose from "mongoose";

const donationSchema = new mongoose.Schema(
    {
        donor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        donorName: {
            type: String,
            required: true,
            trim: true,
        },
        donorEmail: {
            type: String,
            trim: true,
            lowercase: true,
        },
        donorPhone: {
            type: String,
            default: "",
        },
        type: {
            type: String,
            enum: ["money", "product", "therapy_session", "sponsor_child"],
            required: true,
            default: "money",
        },
        amount: {
            type: Number,
            default: 0,
            min: 0,
        },
        productName: {
            type: String,
            default: "",
        },
        therapySessionsCount: {
            type: Number,
            default: 0,
        },
        targetAudience: {
            type: String,
            enum: ["rural_families", "ngos", "schools", "general"],
            default: "rural_families",
        },
        message: {
            type: String,
            default: "",
        },
        status: {
            type: String,
            enum: ["pending", "received", "allocated", "completed"],
            default: "received",
        },
        allocatedTo: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

const Donation = mongoose.model("Donation", donationSchema);
export default Donation;
