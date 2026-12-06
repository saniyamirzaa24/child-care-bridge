import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
    {
        milestone: {
            type: String,
            required: true,
            trim: true,
        },

        achievedDate: {
            type: Date,
            default: null,
        },
    },
    {
        _id: true,
    }
);

const medicalHistorySchema = new mongoose.Schema(
    {
        condition: {
            type: String,
            required: true,
            trim: true,
        },

        details: {
            type: String,
            trim: true,
            default: "",
        },

        diagnosedDate: {
            type: Date,
            default: null,
        },
    },
    {
        _id: true,
    }
);

const therapyHistorySchema = new mongoose.Schema(
    {
        therapyType: {
            type: String,
            required: true,
            trim: true,
        },

        therapistName: {
            type: String,
            trim: true,
            default: "",
        },

        startDate: {
            type: Date,
            default: null,
        },

        endDate: {
            type: Date,
            default: null,
        },

        notes: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        _id: true,
    }
);

const emergencyContactSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            default: "",
        },

        phone: {
            type: String,
            trim: true,
            default: "",
        },

        relation: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        _id: false,
    }
);

const childSchema = new mongoose.Schema(
    {
        parent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        dob: {
            type: Date,
            required: true,
        },

        gender: {
            type: String,
            enum: [
                "Male",
                "Female",
                "Other",
                "Prefer not to say",
            ],
            required: true,
        },

        height: {
            type: Number,
            min: 0,
            default: null,
        },

        weight: {
            type: Number,
            min: 0,
            default: null,
        },

        bloodGroup: {
            type: String,
            enum: [
                "",
                "A+",
                "A-",
                "B+",
                "B-",
                "AB+",
                "AB-",
                "O+",
                "O-",
            ],
            default: "",
        },

        allergies: {
            type: [String],
            default: [],
        },

        medicalHistory: {
            type: [medicalHistorySchema],
            default: [],
        },

        therapyHistory: {
            type: [therapyHistorySchema],
            default: [],
        },

        milestones: {
            type: [milestoneSchema],
            default: [],
        },

        emergencyContact: {
            type: emergencyContactSchema,
            default: () => ({}),
        },

        profileImage: {
            type: String,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const Child = mongoose.model("Child", childSchema);

export default Child;