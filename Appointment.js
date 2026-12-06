import mongoose from "mongoose";

const appointmentSchema =
    new mongoose.Schema(
        {
            parent: {
                type:
                    mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },

            child: {
                type:
                    mongoose.Schema.Types.ObjectId,
                ref: "Child",
                required: true,
            },

            professionalType: {
                type: String,
                enum: [
                    "THERAPIST",
                    "DOCTOR",
                ],
                required: true,
            },

            therapist: {
                type:
                    mongoose.Schema.Types.ObjectId,
                ref: "Therapist",
                default: null,
            },

            doctor: {
                type:
                    mongoose.Schema.Types.ObjectId,
                ref: "Doctor",
                default: null,
            },

            appointmentDate: {
                type: Date,
                required: true,
            },

            startTime: {
                type: String,
                required: true,
            },

            endTime: {
                type: String,
                required: true,
            },

            consultationMode: {
                type: String,
                enum: [
                    "Online",
                    "Offline",
                ],
                default: "Offline",
            },

            reason: {
                type: String,
                default: "",
            },

            notes: {
                type: String,
                default: "",
            },

            fee: {
                type: Number,
                default: 0,
            },

            status: {
                type: String,
                enum: [
                    "PENDING",
                    "CONFIRMED",
                    "CANCELLED",
                    "COMPLETED",
                    "RESCHEDULED",
                ],
                default: "PENDING",
            },

            paymentStatus: {
                type: String,
                enum: [
                    "PENDING",
                    "PAID",
                    "FAILED",
                    "REFUNDED",
                ],
                default: "PENDING",
            },
        },
        {
            timestamps: true,
        }
    );

appointmentSchema.index({
    parent: 1,
    appointmentDate: 1,
});

appointmentSchema.index({
    therapist: 1,
    appointmentDate: 1,
});

appointmentSchema.index({
    doctor: 1,
    appointmentDate: 1,
});

export default mongoose.model(
    "Appointment",
    appointmentSchema
);