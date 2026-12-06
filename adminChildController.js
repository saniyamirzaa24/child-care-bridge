import Child from "../models/Child.js";
import User from "../models/User.js";
import Progress from "../models/Progress.js";
import Screening from "../models/Screening.js";
import AdminAuditLog from "../models/AdminAuditLog.js";

// ======================================================
// AUDIT LOGGER
// ======================================================

const createAuditLog = async ({
    req,
    action,
    resourceId = null,
    metadata = {},
}) => {
    try {
        if (!req.user?._id) {
            return;
        }

        await AdminAuditLog.create({
            admin: req.user._id,
            action,
            resourceType: "Child",
            resourceId,
            metadata,
            ipAddress:
                req.headers["x-forwarded-for"] ||
                req.socket?.remoteAddress ||
                "",
            userAgent: req.headers["user-agent"] || "",
        });
    } catch (error) {
        console.error(
            "AUDIT LOG ERROR:",
            error.message
        );
    }
};

// ======================================================
// HELPER
// ======================================================

const normalizeChild = (child) => {
    const raw = child?.toObject
        ? child.toObject()
        : child;

    return {
        _id: raw._id,

        name:
            raw.name ||
            raw.childName ||
            "Unnamed Child",

        dateOfBirth:
            raw.dateOfBirth ||
            raw.dob ||
            null,

        age:
            raw.age ??
            null,

        gender:
            raw.gender ||
            "Not specified",

        height:
            raw.height ??
            null,

        weight:
            raw.weight ??
            null,

        developmentAreas:
            raw.developmentAreas ||
            raw.developmentAreasOfConcern ||
            raw.areas ||
            [],

        therapyHistory:
            raw.therapyHistory ||
            raw.therapies ||
            [],

        activities:
            raw.activities ||
            [],

        uploadedReports:
            raw.uploadedReports ||
            raw.reports ||
            [],

        profileImage:
            raw.profileImage ||
            raw.photo ||
            raw.image ||
            "",

        status:
            raw.status ||
            "Active",

        isActive:
            raw.isActive !== false,

        createdAt:
            raw.createdAt,

        updatedAt:
            raw.updatedAt,

        parent:
            raw.parent,
    };
};

// ======================================================
// GET ALL CHILDREN
// GET /api/admin/children
// ======================================================

export const getAdminChildren = async (
    req,
    res
) => {
    try {
        const {
            search = "",
            gender = "",
            status = "",
            page = 1,
            limit = 20,
        } = req.query;

        const pageNumber =
            Math.max(Number(page), 1);

        const limitNumber =
            Math.min(
                Math.max(Number(limit), 1),
                100
            );

        const skip =
            (pageNumber - 1) *
            limitNumber;

        const query = {};

        if (gender) {
            query.gender = gender;
        }

        if (status === "active") {
            query.isActive = true;
        }

        if (status === "inactive") {
            query.isActive = false;
        }

        if (search.trim()) {
            query.$or = [
                {
                    name: {
                        $regex: search.trim(),
                        $options: "i",
                    },
                },
            ];
        }

        const [
            children,
            total,
        ] = await Promise.all([
            Child.find(query)
                .populate(
                    "parent",
                    "name email phone isActive"
                )
                .sort({
                    createdAt: -1,
                })
                .skip(skip)
                .limit(limitNumber)
                .lean(),

            Child.countDocuments(query),
        ]);

        await createAuditLog({
            req,
            action: "VIEW_CHILD_LIST",
            metadata: {
                search,
                gender,
                status,
                resultCount: children.length,
            },
        });

        res.status(200).json({
            success: true,

            children: children.map(
                normalizeChild
            ),

            pagination: {
                page: pageNumber,
                limit: limitNumber,
                total,
                totalPages:
                    Math.ceil(
                        total /
                            limitNumber
                    ),
            },
        });
    } catch (error) {
        console.error(
            "GET ADMIN CHILDREN ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Unable to load child profiles.",
        });
    }
};

// ======================================================
// GET CHILD PROFILE
// GET /api/admin/children/:id
// ======================================================

export const getAdminChildProfile = async (
    req,
    res
) => {
    try {
        const { id } = req.params;

        const child =
            await Child.findById(id)
                .populate(
                    "parent",
                    "name email phone language isActive createdAt"
                )
                .lean();

        if (!child) {
            return res.status(404).json({
                success: false,
                message:
                    "Child profile not found.",
            });
        }

        const [
            progress,
            screenings,
        ] = await Promise.all([
            Progress.find({
                child: id,
            })
                .sort({
                    recordedAt: -1,
                    createdAt: -1,
                })
                .lean(),

            Screening.find({
                child: id,
            })
                .sort({
                    createdAt: -1,
                })
                .lean(),
        ]);

        await createAuditLog({
            req,
            action: "VIEW_CHILD_PROFILE",
            resourceId: child._id,
            metadata: {
                childName:
                    child.name ||
                    child.childName ||
                    "",
                parentId:
                    child.parent?._id ||
                    child.parent ||
                    null,
            },
        });

        res.status(200).json({
            success: true,

            child: normalizeChild(child),

            progress: progress || [],

            screenings:
                screenings || [],
        });
    } catch (error) {
        console.error(
            "GET ADMIN CHILD PROFILE ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Unable to load child profile.",
        });
    }
};

// ======================================================
// VIEW CHILD REPORT
// GET /api/admin/children/:id/reports/:reportIndex
// ======================================================

export const viewAdminChildReport = async (
    req,
    res
) => {
    try {
        const {
            id,
            reportIndex,
        } = req.params;

        const index =
            Number(reportIndex);

        if (
            Number.isNaN(index) ||
            index < 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid report.",
            });
        }

        const child =
            await Child.findById(id)
                .select(
                    "name childName uploadedReports reports"
                )
                .lean();

        if (!child) {
            return res.status(404).json({
                success: false,
                message:
                    "Child profile not found.",
            });
        }

        const reports =
            child.uploadedReports ||
            child.reports ||
            [];

        const report =
            reports[index];

        if (!report) {
            return res.status(404).json({
                success: false,
                message:
                    "Report not found.",
            });
        }

        await createAuditLog({
            req,
            action: "VIEW_CHILD_REPORT",
            resourceId: child._id,
            metadata: {
                childName:
                    child.name ||
                    child.childName ||
                    "",
                reportIndex: index,
                reportName:
                    report.name ||
                    report.fileName ||
                    "Child Report",
            },
        });

        res.status(200).json({
            success: true,

            report: {
                name:
                    report.name ||
                    report.fileName ||
                    "Child Report",

                url:
                    report.url ||
                    report.secure_url ||
                    report.fileUrl ||
                    "",

                type:
                    report.type ||
                    report.mimeType ||
                    "",

                uploadedAt:
                    report.uploadedAt ||
                    report.createdAt ||
                    null,
            },
        });
    } catch (error) {
        console.error(
            "VIEW ADMIN CHILD REPORT ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Unable to open child report.",
        });
    }
};

// ======================================================
// GET CHILD AUDIT LOGS
// GET /api/admin/children/:id/audit-logs
// ======================================================

export const getChildAuditLogs = async (
    req,
    res
) => {
    try {
        const { id } = req.params;

        const logs =
            await AdminAuditLog.find({
                resourceType: "Child",
                resourceId: id,
            })
                .populate(
                    "admin",
                    "name email role"
                )
                .sort({
                    createdAt: -1,
                })
                .limit(100)
                .lean();

        res.status(200).json({
            success: true,
            logs,
        });
    } catch (error) {
        console.error(
            "GET CHILD AUDIT LOGS ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Unable to load audit history.",
        });
    }
};