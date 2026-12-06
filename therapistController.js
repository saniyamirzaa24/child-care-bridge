import mongoose from "mongoose";
import Therapist from "../models/Therapist.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import TherapyRequest from "../models/TherapyRequest.js";
import Child from "../models/Child.js";
import TherapyPlan from "../models/TherapyPlan.js";
import TherapySessionRecord from "../models/TherapySessionRecord.js";
import TherapyProductRecommendation from "../models/TherapyProductRecommendation.js";
import Progress from "../models/Progress.js";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";

// Only therapists verified by admin and active on platform
const getVerifiedTherapistQuery = () => ({
    role: "therapist",
    verificationStatus: "verified",
    isActive: true,
});

// Helper: Ensure a Therapist profile document exists for this user
export const getOrCreateTherapistProfile = async (user) => {
    let profile = await Therapist.findOne({ user: user._id });
    if (!profile) {
        profile = await Therapist.findOne({ email: user.email });
        if (profile) {
            profile.user = user._id;
            await profile.save();
        } else {
            profile = await Therapist.create({
                user: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone || "",
                specialization: user.specialization || "Speech & Language Therapy",
                specializations: user.specialization ? [user.specialization] : ["Speech & Language Therapy", "Child Development"],
                qualification: "Master of Speech-Language Pathology / B.O.T",
                experience: 4,
                consultationFee: 700,
                languages: ["English", "Hindi"],
                consultationModes: ["Online", "Offline"],
                isApproved: user.verificationStatus === "verified",
                isActive: user.isActive !== false,
                verificationStatus: user.verificationStatus || "pending",
                verificationDocument: user.verificationDocument || "",
                rejectionReason: user.rejectionReason || "",
                registrationNumber: user.registrationNumber || "",
                availability: [
                    { day: "Monday", startTime: "09:00", endTime: "17:00" },
                    { day: "Tuesday", startTime: "09:00", endTime: "17:00" },
                    { day: "Wednesday", startTime: "09:00", endTime: "17:00" },
                    { day: "Thursday", startTime: "09:00", endTime: "17:00" },
                    { day: "Friday", startTime: "09:00", endTime: "17:00" },
                ],
            });
        }
    }
    return profile;
};

// ======================================================
// PUBLIC ENDPOINTS (Preserved & Enhanced)
// ======================================================

export const getApprovedTherapists = async (req, res) => {
    try {
        const { specialization, city, mode, search } = req.query;

        const filter = {
            isApproved: true,
            isActive: true,
        };

        if (specialization) {
            filter.$or = [
                { specialization: { $regex: specialization, $options: "i" } },
                { specializations: { $regex: specialization, $options: "i" } },
            ];
        }

        if (city) {
            filter["location.city"] = {
                $regex: city,
                $options: "i",
            };
        }

        if (mode) {
            filter.consultationModes = mode;
        }

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { specialization: { $regex: search, $options: "i" } },
                { specializations: { $regex: search, $options: "i" } },
                { qualification: { $regex: search, $options: "i" } },
                { clinic: { $regex: search, $options: "i" } },
            ];
        }

        const results = await Therapist.find(filter)
            .populate({
                path: "user",
                match: getVerifiedTherapistQuery(),
                select: "name email phone role verificationStatus isActive",
            })
            .sort({
                rating: -1,
                experience: -1,
            })
            .lean();

        // Populate's match does not remove the Therapist document.
        // Filter out profiles whose linked User is not verified or active.
        const therapists = results.filter(
            (therapist) =>
                therapist.user &&
                therapist.user.role === "therapist" &&
                therapist.user.verificationStatus === "verified" &&
                therapist.user.isActive === true
        );

        res.json({
            success: true,
            count: therapists.length,
            therapists,
        });
    } catch (error) {
        console.error("Get therapists error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load therapists.",
        });
    }
};

export const getTherapistById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid therapist ID format.",
            });
        }

        const therapist = await Therapist.findOne({
            $or: [{ _id: req.params.id }, { user: req.params.id }],
            isApproved: true,
            isActive: true,
        })
            .populate({
                path: "user",
                select: "name email phone role verificationStatus isActive",
            })
            .lean();

        if (
            therapist &&
            therapist.user &&
            therapist.user.verificationStatus === "verified" &&
            therapist.user.isActive === true
        ) {
            return res.json({
                success: true,
                therapist,
                doctor: therapist,
                data: therapist,
                professionalType: "therapist",
            });
        }

        // Cross-collection fallback: check Doctor if ID belongs to a doctor
        const doctor = await Doctor.findOne({
            $or: [{ _id: req.params.id }, { user: req.params.id }],
            isApproved: true,
            isActive: true,
        })
            .populate({
                path: "user",
                select: "name email phone role verificationStatus isActive",
            })
            .lean();

        if (
            doctor &&
            doctor.user &&
            doctor.user.verificationStatus === "verified" &&
            doctor.user.isActive === true
        ) {
            return res.json({
                success: true,
                therapist: doctor,
                doctor,
                data: doctor,
                professionalType: "doctor",
            });
        }

        return res.status(404).json({
            success: false,
            message: "Therapist not found or not available.",
        });
    } catch (error) {
        console.error("Therapist details error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load therapist.",
        });
    }
};

// ======================================================
// THERAPIST DASHBOARD STATS
// ======================================================

export const getTherapistDashboardStats = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);

        // Fetch all appointments for this therapist
        const appointments = await Appointment.find({
            $or: [{ therapist: profile._id }, { therapist: req.user._id }],
            professionalType: "THERAPIST",
        })
            .populate("child", "name dob gender")
            .populate("parent", "name email phone")
            .sort({ appointmentDate: -1, startTime: -1 })
            .lean();

        // Also fetch therapy requests
        const therapyRequests = await TherapyRequest.find({
            $or: [{ therapist: req.user._id }, { therapist: profile._id }],
        })
            .populate("child", "name dob gender")
            .populate("parent", "name email phone")
            .sort({ createdAt: -1 })
            .lean();

        const pendingRequests = therapyRequests.filter((r) => r.status === "pending").length;

        // Metric breakdown
        const totalAppointments = appointments.length;
        const pendingAppointments = appointments.filter((a) => a.status === "PENDING").length;
        const confirmedAppointments = appointments.filter((a) => a.status === "CONFIRMED").length;
        const completedAppointments = appointments.filter((a) => a.status === "COMPLETED").length;
        const cancelledAppointments = appointments.filter((a) => a.status === "CANCELLED").length;

        // Unique authorized children
        const childIdSet = new Set();
        appointments.forEach((a) => {
            if (a.child && a.child._id) childIdSet.add(a.child._id.toString());
        });
        therapyRequests.forEach((r) => {
            if (r.child && r.child._id) childIdSet.add(r.child._id.toString());
        });

        // Therapy Plans & Session counts
        const activePlansCount = await TherapyPlan.countDocuments({
            therapist: profile._id,
            status: "active",
        });

        const totalPlansCount = await TherapyPlan.countDocuments({
            therapist: profile._id,
        });

        const totalSessionRecordsCount = await TherapySessionRecord.countDocuments({
            therapist: profile._id,
        });

        // Today's appointments
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));

        const todayAppointments = appointments.filter((a) => {
            const aptDate = new Date(a.appointmentDate);
            return aptDate >= startOfDay && aptDate <= endOfDay;
        });

        res.json({
            success: true,
            stats: {
                totalAppointments,
                pendingAppointments,
                confirmedAppointments,
                completedAppointments,
                cancelledAppointments,
                pendingRequests,
                totalChildren: childIdSet.size,
                activeTherapyPlans: activePlansCount,
                totalTherapyPlans: totalPlansCount,
                totalSessionRecords: totalSessionRecordsCount,
                verificationStatus: profile.verificationStatus || req.user.verificationStatus || "pending",
                isApproved: profile.isApproved && req.user.verificationStatus === "verified",
                rejectionReason: profile.rejectionReason || req.user.rejectionReason || "",
                registrationNumber: profile.registrationNumber || req.user.registrationNumber || "",
                consultationFee: profile.consultationFee,
            },
            todayAppointments,
            recentAppointments: appointments.slice(0, 5),
            recentRequests: therapyRequests.slice(0, 5),
        });
    } catch (error) {
        console.error("Therapist dashboard stats error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve dashboard statistics.",
            error: error.message,
        });
    }
};

// ======================================================
// THERAPIST PROFILE MANAGEMENT
// ======================================================

export const getTherapistProfile = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const user = await User.findById(req.user._id).select(
            "name email phone role verificationStatus isApproved rejectionReason registrationNumber verificationDocument"
        );

        res.json({
            success: true,
            profile,
            user,
        });
    } catch (error) {
        console.error("Get therapist profile error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load therapist profile.",
            error: error.message,
        });
    }
};

export const updateTherapistProfile = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);

        const {
            name,
            phone,
            qualification,
            specialization,
            specializations,
            experience,
            consultationFee,
            languages,
            bio,
            clinic,
            hospital,
            registrationNumber,
            location,
            consultationModes,
            availability,
        } = req.body;

        if (name) profile.name = name.trim();
        if (phone !== undefined) profile.phone = phone.trim();
        if (qualification !== undefined) profile.qualification = qualification.trim();
        if (specialization) profile.specialization = specialization.trim();
        if (Array.isArray(specializations)) profile.specializations = specializations;
        if (experience !== undefined) profile.experience = Number(experience) || 0;
        if (consultationFee !== undefined) profile.consultationFee = Number(consultationFee) || 0;
        if (Array.isArray(languages)) profile.languages = languages;
        if (bio !== undefined) profile.bio = bio.trim();
        if (clinic !== undefined) profile.clinic = clinic.trim();
        if (hospital !== undefined) profile.hospital = hospital.trim();
        if (registrationNumber !== undefined) profile.registrationNumber = registrationNumber.trim();
        if (location && typeof location === "object") {
            profile.location = {
                city: location.city ? location.city.trim() : profile.location?.city || "",
                state: location.state ? location.state.trim() : profile.location?.state || "",
                address: location.address ? location.address.trim() : profile.location?.address || "",
            };
        }
        if (Array.isArray(consultationModes)) profile.consultationModes = consultationModes;
        if (Array.isArray(availability)) profile.availability = availability;

        await profile.save();

        // Also update User basic info
        const user = await User.findById(req.user._id);
        if (user) {
            if (name) user.name = name.trim();
            if (phone !== undefined) user.phone = phone.trim();
            if (registrationNumber !== undefined) user.registrationNumber = registrationNumber.trim();
            await user.save();
        }

        res.json({
            success: true,
            message: "Therapist profile updated successfully.",
            profile,
        });
    } catch (error) {
        console.error("Update therapist profile error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update therapist profile.",
            error: error.message,
        });
    }
};

// ======================================================
// VERIFICATION & PROOF SUBMISSION
// ======================================================

export const uploadProofDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No document file was uploaded.",
            });
        }

        const filePath = `/uploads/${req.file.filename}`;
        res.json({
            success: true,
            filePath,
            fileName: req.file.originalname,
            message: "Verification document uploaded successfully.",
        });
    } catch (error) {
        console.error("Upload proof document error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to upload document.",
            error: error.message,
        });
    }
};

export const submitTherapistVerificationProof = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { registrationNumber, qualification, specialization, experience, bio, clinic } = req.body;

        let documentPath = profile.verificationDocument;
        if (req.file) {
            documentPath = `/uploads/${req.file.filename}`;
        } else if (req.body.verificationDocument) {
            documentPath = req.body.verificationDocument;
        }

        if (!documentPath) {
            return res.status(400).json({
                success: false,
                message: "Verification certificate or document is required.",
            });
        }

        if (!registrationNumber && !profile.registrationNumber) {
            return res.status(400).json({
                success: false,
                message: "Professional registration or license number is required.",
            });
        }

        // Update profile
        if (registrationNumber) profile.registrationNumber = registrationNumber.trim();
        if (qualification) profile.qualification = qualification.trim();
        if (specialization) profile.specialization = specialization.trim();
        if (experience !== undefined) profile.experience = Number(experience) || profile.experience;
        if (bio) profile.bio = bio.trim();
        if (clinic) profile.clinic = clinic.trim();
        profile.verificationDocument = documentPath;
        profile.verificationStatus = "pending";
        profile.isApproved = false;
        profile.rejectionReason = "";

        await profile.save();

        // Sync with User document so Admin verification detects it
        await User.findByIdAndUpdate(req.user._id, {
            verificationDocument: documentPath,
            registrationNumber: profile.registrationNumber,
            verificationStatus: "pending",
            isApproved: false,
            rejectionReason: "",
        });

        res.json({
            success: true,
            message: "Verification proof submitted successfully. Your credentials are now under review by our administration.",
            profile,
        });
    } catch (error) {
        console.error("Submit verification proof error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to submit verification proof.",
            error: error.message,
        });
    }
};

export const getTherapistVerificationStatus = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const user = await User.findById(req.user._id).select(
            "verificationStatus isApproved rejectionReason registrationNumber verificationDocument"
        );

        res.json({
            success: true,
            verificationStatus: profile.verificationStatus || user?.verificationStatus || "pending",
            isApproved: profile.isApproved && user?.verificationStatus === "verified",
            rejectionReason: profile.rejectionReason || user?.rejectionReason || "",
            registrationNumber: profile.registrationNumber || user?.registrationNumber || "",
            verificationDocument: profile.verificationDocument || user?.verificationDocument || "",
            qualification: profile.qualification || "",
        });
    } catch (error) {
        console.error("Get verification status error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load verification status.",
            error: error.message,
        });
    }
};

// ======================================================
// APPOINTMENTS & THERAPY REQUESTS
// ======================================================

export const getTherapistAppointments = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);

        const { status, date, search } = req.query;

        const query = {
            $or: [{ therapist: profile._id }, { therapist: req.user._id }],
            professionalType: "THERAPIST",
        };

        if (status && status !== "ALL") {
            query.status = status.toUpperCase();
        }

        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);
            query.appointmentDate = { $gte: start, $lte: end };
        }

        let appointments = await Appointment.find(query)
            .populate("parent", "name email phone")
            .populate("child", "name dob gender allergies medicalHistory profileImage")
            .sort({ appointmentDate: -1, startTime: -1 })
            .lean();

        // Also fetch therapy requests
        const reqQuery = {
            $or: [{ therapist: req.user._id }, { therapist: profile._id }],
        };
        if (status && status !== "ALL") {
            reqQuery.status = status.toLowerCase();
        }

        const requests = await TherapyRequest.find(reqQuery)
            .populate("parent", "name email phone")
            .populate("child", "name dob gender allergies medicalHistory profileImage")
            .sort({ createdAt: -1 })
            .lean();

        if (search) {
            const s = search.toLowerCase();
            appointments = appointments.filter((a) =>
                (a.child?.name && a.child.name.toLowerCase().includes(s)) ||
                (a.parent?.name && a.parent.name.toLowerCase().includes(s)) ||
                (a.reason && a.reason.toLowerCase().includes(s))
            );
        }

        res.json({
            success: true,
            count: appointments.length,
            appointments,
            requests,
        });
    } catch (error) {
        console.error("Get therapist appointments error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load appointments.",
            error: error.message,
        });
    }
};

export const updateTherapistAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, notes, therapistMessage } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID.",
            });
        }

        // Try Appointment model first
        let appointment = await Appointment.findById(id);
        if (appointment) {
            if (status) {
                appointment.status = status.toUpperCase();
            }
            if (notes !== undefined) {
                appointment.notes = notes;
            }
            await appointment.save();

            // Notify parent
            if (appointment.parent) {
                await Notification.create({
                    userId: appointment.parent,
                    title: `Therapy Appointment Status: ${appointment.status}`,
                    message: `Your therapy appointment for ${new Date(appointment.appointmentDate).toLocaleDateString()} has been updated to ${appointment.status}.`,
                });
            }

            return res.json({
                success: true,
                message: `Appointment status updated to ${appointment.status}.`,
                appointment,
            });
        }

        // If not in Appointment, try TherapyRequest model
        let request = await TherapyRequest.findById(id);
        if (request) {
            if (status) {
                request.status = status.toLowerCase();
                if (status.toLowerCase() === "accepted") request.acceptedAt = new Date();
                if (status.toLowerCase() === "rejected") request.rejectedAt = new Date();
            }
            if (therapistMessage !== undefined) {
                request.therapistMessage = therapistMessage;
            }
            await request.save();

            // Notify parent
            if (request.parent) {
                await Notification.create({
                    userId: request.parent,
                    title: `Therapy Request Update: ${request.status.toUpperCase()}`,
                    message: `Your therapy request has been marked as ${request.status}. ${therapistMessage || ""}`,
                });
            }

            return res.json({
                success: true,
                message: `Therapy request marked as ${request.status}.`,
                request,
            });
        }

        return res.status(404).json({
            success: false,
            message: "Appointment or request record not found.",
        });
    } catch (error) {
        console.error("Update appointment status error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update appointment status.",
            error: error.message,
        });
    }
};

// ======================================================
// SCHEDULE & AVAILABILITY
// ======================================================

export const getTherapistAvailability = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        res.json({
            success: true,
            availability: profile.availability || [],
            consultationModes: profile.consultationModes || ["Online", "Offline"],
            consultationFee: profile.consultationFee,
        });
    } catch (error) {
        console.error("Get availability error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve availability.",
            error: error.message,
        });
    }
};

export const updateTherapistAvailability = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { availability, consultationModes, consultationFee } = req.body;

        if (Array.isArray(availability)) {
            profile.availability = availability;
        }
        if (Array.isArray(consultationModes)) {
            profile.consultationModes = consultationModes;
        }
        if (consultationFee !== undefined) {
            profile.consultationFee = Number(consultationFee) || profile.consultationFee;
        }

        await profile.save();

        res.json({
            success: true,
            message: "Therapist availability and consultation settings updated successfully.",
            availability: profile.availability,
            consultationModes: profile.consultationModes,
            consultationFee: profile.consultationFee,
        });
    } catch (error) {
        console.error("Update availability error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update availability.",
            error: error.message,
        });
    }
};

// ======================================================
// AUTHORIZED CLIENT / CHILD RECORDS
// ======================================================

export const getTherapistChildren = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);

        // Fetch child IDs authorized through appointments, therapy requests, or therapy plans
        const appointments = await Appointment.find({
            $or: [{ therapist: profile._id }, { therapist: req.user._id }],
            professionalType: "THERAPIST",
        }).select("child");

        const requests = await TherapyRequest.find({
            $or: [{ therapist: req.user._id }, { therapist: profile._id }],
        }).select("child");

        const plans = await TherapyPlan.find({
            therapist: profile._id,
        }).select("child");

        const childIds = new Set();
        appointments.forEach((a) => a.child && childIds.add(a.child.toString()));
        requests.forEach((r) => r.child && childIds.add(r.child.toString()));
        plans.forEach((p) => p.child && childIds.add(p.child.toString()));

        const children = await Child.find({
            _id: { $in: Array.from(childIds) },
        })
            .populate("parent", "name email phone")
            .lean();

        // Enrich with active plan and latest session info
        const enrichedChildren = await Promise.all(
            children.map(async (child) => {
                const activePlan = await TherapyPlan.findOne({
                    therapist: profile._id,
                    child: child._id,
                    status: "active",
                }).lean();

                const sessionCount = await TherapySessionRecord.countDocuments({
                    therapist: profile._id,
                    child: child._id,
                });

                const latestSession = await TherapySessionRecord.findOne({
                    therapist: profile._id,
                    child: child._id,
                })
                    .sort({ sessionDate: -1 })
                    .lean();

                return {
                    ...child,
                    activePlan: activePlan || null,
                    sessionCount,
                    latestSession: latestSession || null,
                };
            })
        );

        res.json({
            success: true,
            count: enrichedChildren.length,
            children: enrichedChildren,
        });
    } catch (error) {
        console.error("Get therapist children error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve client records.",
            error: error.message,
        });
    }
};

export const getTherapistChildDetails = async (req, res) => {
    try {
        const { childId } = req.params;
        if (!mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID format.",
            });
        }

        const profile = await getOrCreateTherapistProfile(req.user);

        // Security check: verify this therapist has access to this child
        const hasAppointment = await Appointment.exists({
            $or: [{ therapist: profile._id }, { therapist: req.user._id }],
            child: childId,
        });
        const hasRequest = await TherapyRequest.exists({
            $or: [{ therapist: req.user._id }, { therapist: profile._id }],
            child: childId,
        });
        const hasPlan = await TherapyPlan.exists({
            therapist: profile._id,
            child: childId,
        });

        if (!hasAppointment && !hasRequest && !hasPlan) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You do not have an active consultation or therapy link with this child.",
            });
        }

        const child = await Child.findById(childId)
            .populate("parent", "name email phone")
            .lean();

        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child record not found.",
            });
        }

        // Child's therapy plans with this therapist
        const therapyPlans = await TherapyPlan.find({
            therapist: profile._id,
            child: childId,
        })
            .sort({ createdAt: -1 })
            .lean();

        // Child's session records with this therapist
        const sessionRecords = await TherapySessionRecord.find({
            therapist: profile._id,
            child: childId,
        })
            .sort({ sessionDate: -1 })
            .lean();

        // Child's appointments with this therapist
        const appointments = await Appointment.find({
            $or: [{ therapist: profile._id }, { therapist: req.user._id }],
            child: childId,
        })
            .sort({ appointmentDate: -1 })
            .lean();

        // Child's progress metrics
        const progressRecords = await Progress.find({
            child: childId,
        })
            .sort({ recordedAt: -1 })
            .lean();

        // Recommended products
        const recommendedProducts = await TherapyProductRecommendation.find({
            therapist: profile._id,
            child: childId,
        })
            .populate("product")
            .sort({ recommendedDate: -1 })
            .lean();

        res.json({
            success: true,
            child,
            therapyPlans,
            sessionRecords,
            appointments,
            progressRecords,
            recommendedProducts,
        });
    } catch (error) {
        console.error("Get child details error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve child clinical profile.",
            error: error.message,
        });
    }
};

// ======================================================
// THERAPY PLANS MANAGEMENT
// ======================================================

export const getTherapistTherapyPlans = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { childId, status } = req.query;

        const query = { therapist: profile._id };
        if (childId && mongoose.isValidObjectId(childId)) {
            query.child = childId;
        }
        if (status) {
            query.status = status;
        }

        const plans = await TherapyPlan.find(query)
            .populate("child", "name dob gender profileImage")
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            count: plans.length,
            plans,
        });
    } catch (error) {
        console.error("Get therapy plans error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve therapy plans.",
            error: error.message,
        });
    }
};

export const createTherapyPlan = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const {
            childId,
            title,
            therapyType,
            domain,
            baselineObservations,
            shortTermGoals,
            longTermGoals,
            recommendedActivities,
            homePracticeInstructions,
            parentGuidance,
            sessionFrequency,
            sessionDuration,
            startDate,
            targetReviewDate,
            status,
        } = req.body;

        if (!childId || !mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Valid child ID is required to create a therapy plan.",
            });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Plan title is required.",
            });
        }

        const plan = await TherapyPlan.create({
            therapist: profile._id,
            child: childId,
            title: title.trim(),
            therapyType: therapyType || profile.specialization || "Speech & Communication",
            domain: domain || "Communication & Language",
            baselineObservations: baselineObservations || "",
            shortTermGoals: Array.isArray(shortTermGoals) ? shortTermGoals : [],
            longTermGoals: Array.isArray(longTermGoals) ? longTermGoals : [],
            recommendedActivities: Array.isArray(recommendedActivities) ? recommendedActivities : [],
            homePracticeInstructions: homePracticeInstructions || "",
            parentGuidance: parentGuidance || "",
            sessionFrequency: sessionFrequency || "2 sessions / week",
            sessionDuration: Number(sessionDuration) || 45,
            startDate: startDate ? new Date(startDate) : new Date(),
            targetReviewDate: targetReviewDate ? new Date(targetReviewDate) : null,
            status: status || "active",
        });

        // Notify child's parent
        const child = await Child.findById(childId);
        if (child && child.parent) {
            await Notification.create({
                userId: child.parent,
                title: "New Therapy Plan Created",
                message: `Therapist ${profile.name} created a new therapy plan "${plan.title}" for ${child.name}.`,
            });
        }

        res.status(201).json({
            success: true,
            message: "Therapy plan created successfully.",
            plan,
        });
    } catch (error) {
        console.error("Create therapy plan error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to create therapy plan.",
            error: error.message,
        });
    }
};

export const updateTherapyPlan = async (req, res) => {
    try {
        const { planId } = req.params;
        if (!mongoose.isValidObjectId(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid therapy plan ID.",
            });
        }

        const profile = await getOrCreateTherapistProfile(req.user);
        const plan = await TherapyPlan.findOne({
            _id: planId,
            therapist: profile._id,
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Therapy plan not found or access unauthorized.",
            });
        }

        const fields = [
            "title",
            "therapyType",
            "domain",
            "baselineObservations",
            "shortTermGoals",
            "longTermGoals",
            "recommendedActivities",
            "homePracticeInstructions",
            "parentGuidance",
            "sessionFrequency",
            "sessionDuration",
            "targetReviewDate",
            "status",
        ];

        fields.forEach((field) => {
            if (req.body[field] !== undefined) {
                plan[field] = req.body[field];
            }
        });

        if (req.body.progressNote) {
            plan.progressNotes.push({
                note: req.body.progressNote,
                date: new Date(),
                updatedBy: profile.name,
            });
        }

        await plan.save();

        res.json({
            success: true,
            message: "Therapy plan updated successfully.",
            plan,
        });
    } catch (error) {
        console.error("Update therapy plan error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update therapy plan.",
            error: error.message,
        });
    }
};

// ======================================================
// CLINICAL SESSION RECORDS
// ======================================================

export const getTherapistSessionRecords = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { childId, planId } = req.query;

        const query = { therapist: profile._id };
        if (childId && mongoose.isValidObjectId(childId)) {
            query.child = childId;
        }
        if (planId && mongoose.isValidObjectId(planId)) {
            query.therapyPlan = planId;
        }

        const sessions = await TherapySessionRecord.find(query)
            .populate("child", "name dob gender profileImage")
            .populate("therapyPlan", "title therapyType")
            .sort({ sessionDate: -1 })
            .lean();

        res.json({
            success: true,
            count: sessions.length,
            sessions,
        });
    } catch (error) {
        console.error("Get session records error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve session records.",
            error: error.message,
        });
    }
};

export const createSessionRecord = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const {
            childId,
            appointmentId,
            therapyPlanId,
            sessionDate,
            durationMinutes,
            sessionType,
            mode,
            activitiesPerformed,
            observations,
            childEngagement,
            progressNotes,
            homeExerciseAssigned,
            parentFeedback,
            nextSessionGoal,
        } = req.body;

        if (!childId || !mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Valid child ID is required to create a session record.",
            });
        }

        const session = await TherapySessionRecord.create({
            therapist: profile._id,
            child: childId,
            appointment: appointmentId && mongoose.isValidObjectId(appointmentId) ? appointmentId : null,
            therapyPlan: therapyPlanId && mongoose.isValidObjectId(therapyPlanId) ? therapyPlanId : null,
            sessionDate: sessionDate ? new Date(sessionDate) : new Date(),
            durationMinutes: Number(durationMinutes) || 45,
            sessionType: sessionType || profile.specialization || "Therapy Session",
            mode: mode || "Offline",
            activitiesPerformed: Array.isArray(activitiesPerformed) ? activitiesPerformed : [],
            observations: observations || "",
            childEngagement: childEngagement || "Good",
            progressNotes: progressNotes || "",
            homeExerciseAssigned: homeExerciseAssigned || "",
            parentFeedback: parentFeedback || "",
            nextSessionGoal: nextSessionGoal || "",
        });

        // If appointment was linked, optionally mark appointment completed
        if (appointmentId && mongoose.isValidObjectId(appointmentId)) {
            await Appointment.findByIdAndUpdate(appointmentId, {
                status: "COMPLETED",
                notes: progressNotes || "Session completed successfully.",
            });
        }

        res.status(201).json({
            success: true,
            message: "Clinical session record saved successfully.",
            session,
        });
    } catch (error) {
        console.error("Create session record error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to save session record.",
            error: error.message,
        });
    }
};

// ======================================================
// CHILD PROGRESS TRACKING
// ======================================================

export const getTherapistChildProgress = async (req, res) => {
    try {
        const { childId } = req.params;
        if (!mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        const progressRecords = await Progress.find({ child: childId })
            .sort({ recordedAt: -1 })
            .lean();

        res.json({
            success: true,
            count: progressRecords.length,
            progressRecords,
        });
    } catch (error) {
        console.error("Get child progress error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve child progress records.",
            error: error.message,
        });
    }
};

export const recordChildProgress = async (req, res) => {
    try {
        const { childId } = req.params;
        if (!mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        const { category, score, activitiesCompleted, notes, milestones } = req.body;

        if (!category || score === undefined) {
            return res.status(400).json({
                success: false,
                message: "Category and score are required.",
            });
        }

        // Get previous score if any
        const latest = await Progress.findOne({ child: childId, category }).sort({ recordedAt: -1 });
        const previousScore = latest ? latest.score : 0;

        const newRecord = await Progress.create({
            child: childId,
            category,
            score: Number(score),
            previousScore,
            activitiesCompleted: Number(activitiesCompleted) || 0,
            notes: notes || "",
            milestones: Array.isArray(milestones) ? milestones : [],
            recordedAt: new Date(),
        });

        res.status(201).json({
            success: true,
            message: "Child progress recorded successfully.",
            record: newRecord,
        });
    } catch (error) {
        console.error("Record child progress error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to record child progress.",
            error: error.message,
        });
    }
};

// ======================================================
// THERAPY PRODUCT RECOMMENDATIONS
// ======================================================

export const getTherapistProducts = async (req, res) => {
    try {
        const { search, category } = req.query;
        const filter = { isPublished: true };

        if (category) {
            filter.category = category;
        }
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
            ];
        }

        const products = await Product.find(filter)
            .populate("category", "name")
            .select("name price images category stock description rating")
            .limit(50)
            .lean();

        res.json({
            success: true,
            count: products.length,
            products,
        });
    } catch (error) {
        console.error("Get products error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load products.",
            error: error.message,
        });
    }
};

export const recommendProductToChild = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { childId, productId, clinicalReason, usageInstructions, priority, therapyPlanId } = req.body;

        if (!childId || !mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Valid child ID is required.",
            });
        }
        if (!productId || !mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID is required.",
            });
        }
        if (!clinicalReason || !clinicalReason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Clinical recommendation reason is required.",
            });
        }

        const child = await Child.findById(childId);
        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child record not found.",
            });
        }

        const recommendation = await TherapyProductRecommendation.create({
            therapist: profile._id,
            child: childId,
            parent: child.parent,
            product: productId,
            therapyPlan: therapyPlanId && mongoose.isValidObjectId(therapyPlanId) ? therapyPlanId : null,
            clinicalReason: clinicalReason.trim(),
            usageInstructions: usageInstructions ? usageInstructions.trim() : "",
            priority: priority || "Medium",
        });

        // Notify parent
        if (child.parent) {
            const product = await Product.findById(productId);
            await Notification.create({
                userId: child.parent,
                title: "New Therapy Product Recommendation",
                message: `Therapist ${profile.name} recommended "${product?.name || "a therapy product"}" for ${child.name}. Reason: ${clinicalReason}`,
            });
        }

        res.status(201).json({
            success: true,
            message: "Therapy product recommended to child successfully.",
            recommendation,
        });
    } catch (error) {
        console.error("Recommend product error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to create product recommendation.",
            error: error.message,
        });
    }
};

export const getTherapistProductRecommendations = async (req, res) => {
    try {
        const profile = await getOrCreateTherapistProfile(req.user);
        const { childId } = req.query;

        const query = { therapist: profile._id };
        if (childId && mongoose.isValidObjectId(childId)) {
            query.child = childId;
        }

        const recommendations = await TherapyProductRecommendation.find(query)
            .populate("child", "name dob profileImage")
            .populate("product", "name price images category")
            .sort({ recommendedDate: -1 })
            .lean();

        res.json({
            success: true,
            count: recommendations.length,
            recommendations,
        });
    } catch (error) {
        console.error("Get product recommendations error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve recommendations.",
            error: error.message,
        });
    }
};

// ======================================================
// NOTIFICATIONS
// ======================================================

export const getTherapistNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ userId: req.user._id })
            .sort({ createdAt: -1 })
            .limit(30)
            .lean();

        res.json({
            success: true,
            notifications,
        });
    } catch (error) {
        console.error("Get therapist notifications error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load notifications.",
            error: error.message,
        });
    }
};

export const markTherapistNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;
        await Notification.findOneAndUpdate(
            { _id: id, userId: req.user._id },
            { read: true }
        );

        res.json({
            success: true,
            message: "Notification marked as read.",
        });
    } catch (error) {
        console.error("Mark notification read error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update notification.",
            error: error.message,
        });
    }
};