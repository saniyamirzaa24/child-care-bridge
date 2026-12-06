import Child from "../models/Child.js";
import Screening from "../models/Screening.js";
import Therapist from "../models/Therapist.js";
import Doctor from "../models/Doctor.js";

import {
    getProfessionalRecommendations,
} from "../services/geminiService.js";

const normalize = (value = "") =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .trim();

const typeMatches = (
    professional,
    recommendedTypes
) => {
    const values = [
        professional.specialization,
        ...(professional.specializations || []),
    ]
        .filter(Boolean)
        .map(normalize);

    return recommendedTypes.some(
        (type) => {
            const normalizedType =
                normalize(type);

            return values.some(
                (value) =>
                    value.includes(
                        normalizedType
                    ) ||
                    normalizedType.includes(
                        value
                    )
            );
        }
    );
};

export const getAIProfessionalRecommendations =
    async (req, res) => {
        try {
            const { childId } = req.body;

            if (!childId) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Child ID is required.",
                });
            }

            const child =
                await Child.findOne({
                    _id: childId,
                    parent: req.user._id,
                }).lean();

            if (!child) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Child profile not found.",
                });
            }

            const screening =
                await Screening.findOne({
                    child: childId,
                    parent: req.user._id,
                })
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            const aiResult =
                await getProfessionalRecommendations(
                    {
                        child,
                        screening,
                    }
                );

            const approvedTherapists =
                await Therapist.find({
                    isApproved: true,
                    isActive: true,
                }).lean();

            const approvedDoctors =
                await Doctor.find({
                    isApproved: true,
                    isActive: true,
                }).lean();

            let therapists =
                approvedTherapists.filter(
                    (therapist) =>
                        typeMatches(
                            therapist,
                            aiResult.recommendedTherapistTypes ||
                                []
                        )
                );

            let doctors =
                approvedDoctors.filter(
                    (doctor) =>
                        typeMatches(
                            doctor,
                            aiResult.recommendedDoctorTypes ||
                                []
                        )
                );

            /*
             * If no exact type is found,
             * don't return random professionals.
             * Return approved professionals so
             * the parent can still browse.
             */

            if (
                therapists.length === 0
            ) {
                therapists =
                    approvedTherapists.slice(
                        0,
                        6
                    );
            }

            if (doctors.length === 0) {
                doctors =
                    approvedDoctors.slice(
                        0,
                        6
                    );
            }

            therapists =
                therapists
                    .sort(
                        (a, b) =>
                            (b.rating || 0) -
                            (a.rating || 0)
                    )
                    .slice(0, 6);

            doctors =
                doctors
                    .sort(
                        (a, b) =>
                            (b.rating || 0) -
                            (a.rating || 0)
                    )
                    .slice(0, 6);

            res.json({
                success: true,

                ai: {
                    recommendedTherapistTypes:
                        aiResult.recommendedTherapistTypes ||
                        [],

                    recommendedDoctorTypes:
                        aiResult.recommendedDoctorTypes ||
                        [],

                    priorityAreas:
                        aiResult.priorityAreas ||
                        [],

                    explanation:
                        aiResult.explanation || "",

                    parentNote:
                        aiResult.parentNote || "",
                },

                therapists,
                doctors,
            });
        } catch (error) {
            console.error(
                "AI recommendation error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    error.message ||
                    "Unable to generate recommendations.",
            });
        }
    };