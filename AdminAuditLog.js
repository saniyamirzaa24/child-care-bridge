import mongoose from "mongoose";

const adminAuditLogSchema = new mongoose.Schema(
    {
        admin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        action: {
            type: String,
            required: true,
            enum: [
                "VIEW_CHILD_LIST",
                "VIEW_CHILD_PROFILE",
                "VIEW_CHILD_REPORT",
            ],
        },

        resourceType: {
            type: String,
            default: "Child",
        },

        resourceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Child",
            default: null,
        },

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },

        ipAddress: {
            type: String,
            default: "",
        },

        userAgent: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

const AdminAuditLog = mongoose.model(
    "AdminAuditLog",
    adminAuditLogSchema
);

export default AdminAuditLog;