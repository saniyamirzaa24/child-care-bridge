import Appointment from "../models/Appointment.js";
import Child from "../models/Child.js";
import Therapist from "../models/Therapist.js";
import Doctor from "../models/Doctor.js";

export const createAppointment =
    async (req, res) => {
        try {
            const {
                childId,
                professionalType,
                professionalId,
                appointmentDate,
                startTime,
                endTime,
                consultationMode,
                reason,
                notes,
            } = req.body;

            if (
                !childId ||
                !professionalType ||
                !professionalId ||
                !appointmentDate ||
                !startTime ||
                !endTime
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Please provide all required appointment details.",
                });
            }

            const child =
                await Child.findOne({
                    _id: childId,
                    parent: req.user._id,
                });

            if (!child) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Child profile not found.",
                });
            }

            const normType = String(professionalType).toUpperCase();
            let professional;
            let query;
            let expectedRole;

            if (normType === "THERAPIST") {
                expectedRole = "therapist";
                professional = await Therapist.findOne({
                    _id: professionalId,
                    isApproved: true,
                    isActive: true,
                }).populate("user");

                query = { therapist: professionalId };
            } else if (normType === "DOCTOR") {
                expectedRole = "doctor";
                professional = await Doctor.findOne({
                    _id: professionalId,
                    isApproved: true,
                    isActive: true,
                }).populate("user");

                query = { doctor: professionalId };
            } else {
                return res.status(400).json({
                    success: false,
                    message: "Invalid professional type.",
                });
            }

            if (
                !professional ||
                !professional.user ||
                professional.user.role !== expectedRole ||
                professional.user.verificationStatus !== "verified" ||
                professional.user.isActive !== true ||
                professional.isApproved !== true ||
                professional.isActive !== true
            ) {
                return res.status(400).json({
                    success: false,
                    message: "This professional is not verified or available for booking appointments.",
                });
            }

            const existing =
                await Appointment.findOne({
                    ...query,
                    appointmentDate:
                        new Date(
                            appointmentDate
                        ),
                    startTime,
                    status: {
                        $in: [
                            "PENDING",
                            "CONFIRMED",
                        ],
                    },
                });

            if (existing) {
                return res.status(409).json({
                    success: false,
                    message:
                        "This appointment slot is already booked.",
                });
            }

            const appointment =
                await Appointment.create({
                    parent: req.user._id,

                    child: childId,

                    professionalType: normType,

                    therapist:
                        normType ===
                            "THERAPIST"
                            ? professionalId
                            : null,

                    doctor:
                        normType ===
                            "DOCTOR"
                            ? professionalId
                            : null,

                    appointmentDate:
                        new Date(
                            appointmentDate
                        ),

                    startTime,

                    endTime,

                    consultationMode:
                        consultationMode ||
                        "Offline",

                    reason:
                        reason || "",

                    notes:
                        notes || "",

                    fee:
                        professional.consultationFee ||
                        0,

                    status: "PENDING",
                });

            const populated =
                await Appointment.findById(
                    appointment._id
                )
                    .populate(
                        "child",
                        "name dob"
                    )
                    .populate(
                        "therapist"
                    )
                    .populate(
                        "doctor"
                    );

            res.status(201).json({
                success: true,
                message:
                    "Appointment booked successfully.",
                appointment:
                    populated,
            });
        } catch (error) {
            console.error(
                "Create appointment error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to book appointment.",
            });
        }
    };

export const getParentAppointments =
    async (req, res) => {
        try {
            const appointments =
                await Appointment.find({
                    parent: req.user._id,
                })
                    .populate(
                        "child",
                        "name dob"
                    )
                    .populate(
                        "therapist",
                        "name profileImage specialization consultationFee"
                    )
                    .populate(
                        "doctor",
                        "name profileImage specialization consultationFee hospital"
                    )
                    .sort({
                        appointmentDate: -1,
                    });

            res.json({
                success: true,
                appointments,
            });
        } catch (error) {
            console.error(
                "Parent appointments error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to load appointments.",
            });
        }
    };

export const cancelAppointment =
    async (req, res) => {
        try {
            const appointment =
                await Appointment.findOne({
                    _id: req.params.id,
                    parent: req.user._id,
                });

            if (!appointment) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Appointment not found.",
                });
            }

            if (
                appointment.status ===
                    "COMPLETED" ||
                appointment.status ===
                    "CANCELLED"
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "This appointment cannot be cancelled.",
                });
            }

            appointment.status =
                "CANCELLED";

            await appointment.save();

            res.json({
                success: true,
                message:
                    "Appointment cancelled successfully.",
            });
        } catch (error) {
            console.error(
                "Cancel appointment error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to cancel appointment.",
            });
        }
    };