import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import Therapist from "../models/Therapist.js";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import Child from "../models/Child.js";

// Only doctors verified by the admin and active on the platform
const getVerifiedDoctorQuery = () => ({
    role: "doctor",
    verificationStatus: "verified",
    isActive: true,
});

// Helper: Ensure a Doctor profile document exists for this user
const getOrCreateDoctorProfile = async (user) => {
    let profile = await Doctor.findOne({ user: user._id });
    if (!profile) {
        profile = await Doctor.findOne({ email: user.email });
        if (profile) {
            profile.user = user._id;
            await profile.save();
        } else {
            profile = await Doctor.create({
                user: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone || "",
                specialization: user.specialization || "Pediatric Medicine & Child Health",
                qualification: "MBBS, MD Pediatrics",
                experience: 5,
                consultationFee: 800,
                languages: ["English", "Hindi"],
                consultationModes: ["Online", "Offline"],
                isApproved: user.verificationStatus === "verified",
                isActive: user.isActive !== false,
                verificationStatus: user.verificationStatus || "pending",
                verificationDocument: user.verificationDocument || "",
            });
        }
    }
    return profile;
};

// ======================================================
// PUBLIC ENDPOINTS (Preserved)
// ======================================================

// GET /api/doctors
// Get only approved and verified doctors
export const getApprovedDoctors = async (req, res) => {
    try {
        const {
            specialization,
            city,
            mode,
            search,
        } = req.query;

        // Doctor profile must be approved and active
        const filter = {
            isApproved: true,
            isActive: true,
        };

        if (specialization) {
            filter.specialization = {
                $regex: specialization,
                $options: "i",
            };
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
                { qualification: { $regex: search, $options: "i" } },
            ];
        }

        const results = await Doctor.find(filter)
            .populate({
                path: "user",
                match: getVerifiedDoctorQuery(),
                select: "name email phone role verificationStatus isActive",
            })
            .sort({
                rating: -1,
                experience: -1,
            })
            .lean();

        const doctors = results.filter(
            (doctor) =>
                doctor.user &&
                doctor.user.role === "doctor" &&
                doctor.user.verificationStatus === "verified" &&
                doctor.user.isActive === true
        );

        return res.status(200).json({
            success: true,
            count: doctors.length,
            doctors,
        });
    } catch (error) {
        console.error("Get doctors error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load doctors.",
        });
    }
};

// GET /api/doctors/:id
// Get an individual doctor only if approved and verified
export const getDoctorById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found or not available.",
            });
        }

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
            return res.status(200).json({
                success: true,
                doctor,
                data: doctor,
                professionalType: "doctor",
            });
        }

        // Cross-collection fallback: check Therapist if ID belongs to a therapist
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
            return res.status(200).json({
                success: true,
                doctor: therapist,
                therapist,
                data: therapist,
                professionalType: "therapist",
            });
        }

        return res.status(404).json({
            success: false,
            message: "Doctor not found or not available.",
        });
    } catch (error) {
        console.error("Doctor details error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load doctor.",
        });
    }
};

// ======================================================
// DOCTOR DASHBOARD OVERVIEW & METRICS
// GET /api/doctors/dashboard/stats
// ======================================================

export const getDoctorDashboardStats = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        // Fetch all appointments assigned to this doctor
        const appointments = await Appointment.find({ doctor: profile._id })
            .populate("child", "name dob gender")
            .populate("parent", "name phone email")
            .sort({ appointmentDate: -1 });

        const totalAppointments = appointments.length;

        // Today start and end in local time
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        let todayAppointments = 0;
        let upcomingAppointments = 0;
        let completedAppointments = 0;
        let cancelledAppointments = 0;
        let pendingAppointments = 0;

        const uniqueChildren = new Set();

        appointments.forEach((apt) => {
            const aptDate = new Date(apt.appointmentDate);
            if (apt.child) {
                uniqueChildren.add(apt.child._id ? apt.child._id.toString() : apt.child.toString());
            }

            if (apt.status === "COMPLETED") completedAppointments++;
            else if (apt.status === "CANCELLED") cancelledAppointments++;
            else if (apt.status === "PENDING") pendingAppointments++;

            if (aptDate >= startOfToday && aptDate <= endOfToday) {
                todayAppointments++;
            } else if (aptDate > endOfToday && (apt.status === "PENDING" || apt.status === "CONFIRMED")) {
                upcomingAppointments++;
            }
        });

        // Compute profile completion score
        let profileFieldsFilled = 0;
        const requiredProfileFields = [
            profile.name,
            profile.phone,
            profile.specialization,
            profile.qualification,
            profile.experience,
            profile.consultationFee,
            profile.bio,
            profile.hospital || profile.clinic,
            user.verificationDocument || profile.verificationDocument,
        ];
        requiredProfileFields.forEach((val) => {
            if (val) profileFieldsFilled++;
        });
        const profileCompletion = Math.round((profileFieldsFilled / requiredProfileFields.length) * 100);

        return res.status(200).json({
            success: true,
            stats: {
                totalAppointments,
                todayAppointments,
                upcomingAppointments,
                completedAppointments,
                cancelledAppointments,
                pendingAppointments,
                totalPatients: uniqueChildren.size,
                rating: profile.rating || 5.0,
                totalReviews: profile.totalReviews || 0,
                profileCompletion,
                verificationStatus: user.verificationStatus || "pending",
                isApproved: profile.isApproved === true,
                hasProofSubmitted: Boolean(user.verificationDocument || profile.verificationDocument),
                rejectionReason: user.verificationReason || profile.rejectionReason || "",
            },
            recentAppointments: appointments.slice(0, 5),
            doctor: {
                _id: profile._id,
                name: profile.name,
                email: profile.email,
                phone: profile.phone,
                specialization: profile.specialization,
                qualification: profile.qualification,
                profileImage: profile.profileImage || "",
                hospital: profile.hospital,
                clinic: profile.clinic,
                consultationFee: profile.consultationFee,
            },
        });
    } catch (error) {
        console.error("Doctor dashboard stats error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics.",
            error: error.message,
        });
    }
};

// ======================================================
// DOCTOR PROFILE MANAGEMENT
// GET /api/doctors/me
// PUT /api/doctors/me
// ======================================================

export const getDoctorProfile = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        return res.status(200).json({
            success: true,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                verificationStatus: user.verificationStatus,
                verificationDocument: user.verificationDocument || profile.verificationDocument || "",
                verificationReason: user.verificationReason || profile.rejectionReason || "",
                isActive: user.isActive,
            },
            doctor: profile,
        });
    } catch (error) {
        console.error("Get doctor profile error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load doctor profile.",
        });
    }
};

export const updateDoctorProfile = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        const {
            name,
            phone,
            qualification,
            specialization,
            experience,
            consultationFee,
            languages,
            hospital,
            clinic,
            bio,
            location,
            consultationModes,
            profileImage,
        } = req.body;

        // Security: Doctor CANNOT change their role or self-verify
        if (req.body.role && req.body.role !== "doctor") {
            return res.status(403).json({
                success: false,
                message: "You cannot change your account role.",
            });
        }
        if (req.body.isApproved !== undefined || req.body.verificationStatus !== undefined) {
            return res.status(403).json({
                success: false,
                message: "You cannot manually modify your verification status.",
            });
        }

        if (name && name.trim()) {
            user.name = name.trim();
            profile.name = name.trim();
        }
        if (phone && phone.trim()) {
            user.phone = phone.trim();
            profile.phone = phone.trim();
        }
        if (specialization) {
            user.specialization = specialization.trim();
            profile.specialization = specialization.trim();
        }
        if (qualification !== undefined) profile.qualification = qualification.trim();
        if (experience !== undefined) profile.experience = Math.max(0, Number(experience) || 0);
        if (consultationFee !== undefined) profile.consultationFee = Math.max(0, Number(consultationFee) || 0);
        if (Array.isArray(languages)) profile.languages = languages;
        if (hospital !== undefined) profile.hospital = hospital.trim();
        if (clinic !== undefined) profile.clinic = clinic.trim();
        if (bio !== undefined) profile.bio = bio.trim();
        if (profileImage !== undefined) profile.profileImage = profileImage;
        if (Array.isArray(consultationModes)) profile.consultationModes = consultationModes;

        if (location && typeof location === "object") {
            profile.location = {
                city: location.city || profile.location?.city || "",
                state: location.state || profile.location?.state || "",
                address: location.address || profile.location?.address || "",
            };
        }

        await Promise.all([user.save(), profile.save()]);

        return res.status(200).json({
            success: true,
            message: "Doctor profile updated successfully.",
            doctor: profile,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                verificationStatus: user.verificationStatus,
            },
        });
    } catch (error) {
        console.error("Update doctor profile error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update profile.",
            error: error.message,
        });
    }
};

// ======================================================
// MANDATORY PROFESSIONAL PROOF SUBMISSION
// POST /api/doctors/verification/submit
// GET  /api/doctors/verification/status
// ======================================================

export const submitDoctorVerificationProof = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        let {
            registrationNumber,
            qualification,
            specialization,
            documentUrl,
        } = req.body;

        // If file was uploaded via multer diskStorage
        if (req.file) {
            documentUrl = `/uploads/${req.file.filename}`;
        }

        if (!documentUrl && !req.file && !user.verificationDocument) {
            return res.status(400).json({
                success: false,
                message: "Please upload or provide your official medical license or degree document.",
            });
        }

        const finalDoc = documentUrl || user.verificationDocument || profile.verificationDocument;
        if (!finalDoc) {
            return res.status(400).json({
                success: false,
                message: "Medical proof document is required for verification submission.",
            });
        }

        if (registrationNumber && registrationNumber.trim()) {
            profile.registrationNumber = registrationNumber.trim();
        }
        if (qualification && qualification.trim()) {
            profile.qualification = qualification.trim();
        }
        if (specialization && specialization.trim()) {
            profile.specialization = specialization.trim();
            user.specialization = specialization.trim();
        }

        // Update canonical verification fields
        user.verificationDocument = finalDoc;
        user.verificationStatus = "pending";
        user.verificationReason = ""; // Clear previous rejection reason

        profile.verificationDocument = finalDoc;
        profile.verificationStatus = "pending";
        profile.rejectionReason = "";
        profile.isApproved = false; // Must be explicitly approved by Admin!

        await Promise.all([user.save(), profile.save()]);

        return res.status(200).json({
            success: true,
            message: "Professional proof submitted successfully. Your credentials are now pending administrative review.",
            verification: {
                status: "pending",
                documentUrl: finalDoc,
                registrationNumber: profile.registrationNumber,
                isApproved: false,
                submittedAt: new Date(),
            },
        });
    } catch (error) {
        console.error("Submit verification proof error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to submit verification proof.",
            error: error.message,
        });
    }
};

export const getDoctorVerificationStatus = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        return res.status(200).json({
            success: true,
            verification: {
                status: user.verificationStatus || profile.verificationStatus || "pending",
                isApproved: profile.isApproved === true,
                documentUrl: user.verificationDocument || profile.verificationDocument || "",
                registrationNumber: profile.registrationNumber || "",
                rejectionReason: user.verificationReason || profile.rejectionReason || "",
                qualification: profile.qualification || "",
                specialization: profile.specialization || "",
            },
        });
    } catch (error) {
        console.error("Get verification status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load verification status.",
        });
    }
};

// ======================================================
// DOCTOR APPOINTMENTS MANAGEMENT
// GET /api/doctors/appointments
// PUT /api/doctors/appointments/:id/status
// ======================================================

export const getDoctorAppointments = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        const { status, filter } = req.query;

        const query = { doctor: profile._id };

        if (status && status !== "ALL") {
            query.status = status.toUpperCase();
        }

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        if (filter === "today") {
            query.appointmentDate = { $gte: startOfToday, $lte: endOfToday };
        } else if (filter === "upcoming") {
            query.appointmentDate = { $gt: endOfToday };
            query.status = { $in: ["PENDING", "CONFIRMED"] };
        }

        const appointments = await Appointment.find(query)
            .populate("child", "name dob gender bloodGroup medicalConditions allergies milestones")
            .populate("parent", "name email phone")
            .sort({ appointmentDate: -1, startTime: 1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            appointments,
        });
    } catch (error) {
        console.error("Get doctor appointments error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load appointments.",
            error: error.message,
        });
    }
};

export const updateDoctorAppointmentStatus = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);
        const { id } = req.params;
        const { status, notes, consultationNotes, reason } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID.",
            });
        }

        const appointment = await Appointment.findById(id);
        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found.",
            });
        }

        // Security check: Must belong to this doctor
        if (String(appointment.doctor) !== String(profile._id)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only manage your own consultations.",
            });
        }

        const allowedStatuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "RESCHEDULED"];
        if (status && allowedStatuses.includes(status.toUpperCase())) {
            appointment.status = status.toUpperCase();
        }

        if (notes !== undefined) {
            appointment.notes = notes;
        }
        if (consultationNotes !== undefined) {
            appointment.notes = consultationNotes;
        }
        if (reason && status === "CANCELLED") {
            appointment.reason = reason;
        }

        await appointment.save();

        const populated = await Appointment.findById(id)
            .populate("child", "name dob gender")
            .populate("parent", "name phone email");

        return res.status(200).json({
            success: true,
            message: `Appointment updated to ${appointment.status}.`,
            appointment: populated,
        });
    } catch (error) {
        console.error("Update doctor appointment status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update appointment status.",
            error: error.message,
        });
    }
};

// ======================================================
// DOCTOR SCHEDULE AND AVAILABILITY
// GET /api/doctors/availability
// PUT /api/doctors/availability
// ======================================================

export const getDoctorAvailability = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        return res.status(200).json({
            success: true,
            availability: profile.availability || [],
            consultationModes: profile.consultationModes || ["Offline", "Online"],
        });
    } catch (error) {
        console.error("Get doctor availability error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load schedule availability.",
        });
    }
};

export const updateDoctorAvailability = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        const { availability, consultationModes } = req.body;

        if (!Array.isArray(availability)) {
            return res.status(400).json({
                success: false,
                message: "Availability must be an array of schedule slots.",
            });
        }

        // Validate schedule entries
        const validSlots = availability.filter((slot) => slot && slot.day && slot.startTime && slot.endTime);

        profile.availability = validSlots;
        if (Array.isArray(consultationModes)) {
            profile.consultationModes = consultationModes;
        }

        await profile.save();

        return res.status(200).json({
            success: true,
            message: "Weekly schedule availability updated successfully.",
            availability: profile.availability,
        });
    } catch (error) {
        console.error("Update doctor availability error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update availability.",
            error: error.message,
        });
    }
};

// ======================================================
// AUTHORIZED PATIENTS & CHILD RECORDS
// GET /api/doctors/patients
// GET /api/doctors/patients/:childId
// ======================================================

export const getDoctorPatients = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);

        // Security: Find distinct child IDs with an appointment booked for this doctor
        const appointments = await Appointment.find({ doctor: profile._id })
            .populate("child", "name dob gender bloodGroup medicalConditions allergies milestones")
            .populate("parent", "name email phone")
            .sort({ appointmentDate: -1 });

        const patientMap = new Map();

        appointments.forEach((apt) => {
            if (apt.child && apt.child._id) {
                const childId = apt.child._id.toString();
                if (!patientMap.has(childId)) {
                    patientMap.set(childId, {
                        child: apt.child,
                        parent: apt.parent,
                        lastAppointment: apt.appointmentDate,
                        totalAppointments: 1,
                        latestStatus: apt.status,
                    });
                } else {
                    const existing = patientMap.get(childId);
                    existing.totalAppointments += 1;
                }
            }
        });

        const patients = Array.from(patientMap.values());

        return res.status(200).json({
            success: true,
            count: patients.length,
            patients,
        });
    } catch (error) {
        console.error("Get doctor patients error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load patient records.",
        });
    }
};

export const getDoctorPatientDetails = async (req, res) => {
    try {
        const user = req.user;
        const profile = await getOrCreateDoctorProfile(user);
        const { childId } = req.params;

        if (!mongoose.isValidObjectId(childId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid child ID.",
            });
        }

        // Privacy check: Doctor can only access this child if an authorized appointment exists
        const authorizedAppointment = await Appointment.findOne({
            doctor: profile._id,
            child: childId,
        });

        if (!authorizedAppointment) {
            return res.status(403).json({
                success: false,
                message: "Access restricted. You are not authorized to view health records for this child.",
            });
        }

        const child = await Child.findById(childId);
        if (!child) {
            return res.status(404).json({
                success: false,
                message: "Child profile not found.",
            });
        }

        // Find all consultations for this child specifically with THIS doctor
        const consultations = await Appointment.find({
            doctor: profile._id,
            child: childId,
        })
            .populate("parent", "name phone email")
            .sort({ appointmentDate: -1 });

        return res.status(200).json({
            success: true,
            child,
            consultations,
        });
    } catch (error) {
        console.error("Get doctor patient details error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load patient details.",
        });
    }
};

// ======================================================
// UPLOAD PROOF DOCUMENT / IMAGE
// POST /api/doctors/upload-proof
// ======================================================

export const uploadProofDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please choose a file to upload.",
            });
        }

        const fileUrl = `/uploads/${req.file.filename}`;

        return res.status(200).json({
            success: true,
            message: "File uploaded successfully.",
            fileUrl,
            filename: req.file.originalname,
        });
    } catch (error) {
        console.error("Upload proof error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload document.",
        });
    }
};
