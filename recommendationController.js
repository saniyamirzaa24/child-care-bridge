import Child from "../models/Child.js";
import Therapist from "../models/Therapist.js";
import Doctor from "../models/Doctor.js";

import {
    generateProfessionalRecommendations,
} from "../services/geminiService.js";

const normaliseText = (value) => {
    if (!value) {
        return "";
    }

    if (Array.isArray(value)) {
        return value.join(" ");
    }

    if (typeof value === "object") {
        return JSON.stringify(value);
    }

    return String(value);
};

const calculateAge = (dob) => {
    if (!dob) {
        return null;
    }

    const birthDate = new Date(dob);
    const today = new Date();

    let age =
        today.getFullYear() -
        birthDate.getFullYear();

    const month =
        today.getMonth() -
        birthDate.getMonth();

    if (
        month < 0 ||
        (
            month === 0 &&
            today.getDate() <
                birthDate.getDate()
        )
    ) {
        age--;
    }

    return Math.max(age, 0);
};

const deterministicMatching = (
    child,
    therapists,
    doctors
) => {
    const childText =
        normaliseText(child).toLowerCase();

    const scoreProfessional = (
        professional
    ) => {
        const professionalText =
            [
                professional.name,
                professional.specialization,
                ...(professional.specializations ||
                    []),
                professional.qualification,
                ...(professional.languages || []),
                professional.bio,
            ]
                .join(" ")
                .toLowerCase();

        const words =
            childText
                .split(/[^a-zA-Z]+/)
                .filter(
                    (word) =>
                        word.length > 3
                );

        let score = 0;

        words.forEach((word) => {
            if (
                professionalText.includes(
                    word
                )
            ) {
                score++;
            }
        });

        score +=
            Number(
                professional.experience || 0
            ) *
            0.01;

        score +=
            Number(
                professional.rating || 0
            );

        return score;
    };

    const therapistsSorted =
        [...therapists].sort(
            (a, b) =>
                scoreProfessional(b) -
                scoreProfessional(a)
        );

    const doctorsSorted =
        [...doctors].sort(
            (a, b) =>
                scoreProfessional(b) -
                scoreProfessional(a)
        );

    return {
        summary:
            "Professionals were matched using the child's available profile information and the specialties listed by approved professionals.",
        therapists:
            therapistsSorted
                .slice(0, 5)
                .map((therapist) => ({
                    id: therapist._id.toString(),
                    reason:
                        "May be relevant based on the child's available profile information and this professional's listed specialization.",
                })),
        doctors:
            doctorsSorted
                .slice(0, 5)
                .map((doctor) => ({
                    id: doctor._id.toString(),
                    reason:
                        "May be relevant based on the child's available profile information and this doctor's listed specialization.",
                })),
        guidance: [
            "Review the professional profile before booking.",
            "Share relevant child history with the professional during consultation.",
        ],
        disclaimer:
            "These recommendations are educational matching support and do not diagnose or replace professional evaluation.",
    };
};

export const getChildRecommendations =
    async (req, res) => {
        try {
            const childId =
                req.body?.childId ||
                req.params?.childId ||
                req.query?.childId;

            if (!childId) {
                return res.status(400).json({
                    success: false,
                    message: "Child ID is required.",
                });
            }

            let child = null;
            if (req.user?._id) {
                child = await Child.findOne({
                    _id: childId,
                    parent: req.user._id,
                }).lean();
            }

            if (!child) {
                child = await Child.findById(childId).lean();
            }

            if (!child) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Child profile not found.",
                });
            }

            const [
                therapists,
                doctors,
            ] = await Promise.all([
                Therapist.find({
                    isApproved: true,
                    isActive: true,
                })
                    .sort({
                        rating: -1,
                        experience: -1,
                    })
                    .lean(),

                Doctor.find({
                    isApproved: true,
                    isActive: true,
                })
                    .sort({
                        rating: -1,
                        experience: -1,
                    })
                    .lean(),
            ]);

            const childForAI = {
                id: child._id.toString(),
                name: child.name,
                age: calculateAge(
                    child.dob
                ),
                dob: child.dob,
                gender: child.gender,
                height: child.height,
                weight: child.weight,
                bloodGroup:
                    child.bloodGroup,
                medicalHistory:
                    child.medicalHistory ||
                    child.medicalConditions ||
                    "",
                therapyHistory:
                    child.therapyHistory ||
                    "",
                allergies:
                    child.allergies || "",
                milestones:
                    child.milestones || "",
            };

            let recommendations;

            try {
                recommendations =
                    await generateProfessionalRecommendations(
                        {
                            child: childForAI,
                            therapists,
                            doctors,
                        }
                    );
            } catch (aiError) {
                console.error(
                    "Gemini recommendation failed:",
                    aiError.message
                );

                recommendations =
                    deterministicMatching(
                        childForAI,
                        therapists,
                        doctors
                    );
            }

            const therapistMap =
                new Map(
                    therapists.map(
                        (item) => [
                            item._id.toString(),
                            item,
                        ]
                    )
                );

            const doctorMap =
                new Map(
                    doctors.map(
                        (item) => [
                            item._id.toString(),
                            item,
                        ]
                    )
                );

            const validTherapists =
                (
                    recommendations.therapists ||
                    []
                )
                    .filter(
                        (item) =>
                            therapistMap.has(
                                String(item.id)
                            )
                    )
                    .map((item) => ({
                        ...therapistMap.get(
                            String(item.id)
                        ),
                        recommendationReason:
                            item.reason ||
                            "May be relevant based on the child's profile.",
                    }));

            const validDoctors =
                (
                    recommendations.doctors ||
                    []
                )
                    .filter(
                        (item) =>
                            doctorMap.has(
                                String(item.id)
                            )
                    )
                    .map((item) => ({
                        ...doctorMap.get(
                            String(item.id)
                        ),
                        recommendationReason:
                            item.reason ||
                            "May be relevant based on the child's profile.",
                    }));

            const therapistTypes = Array.from(
                new Set(
                    validTherapists
                        .map((t) => t.specialization)
                        .filter(Boolean)
                )
            );

            const doctorTypes = Array.from(
                new Set(
                    validDoctors
                        .map((d) => d.specialization)
                        .filter(Boolean)
                )
            );

            res.json({
                success: true,

                child: childForAI,

                therapists: validTherapists,

                doctors: validDoctors,

                ai: {
                    explanation:
                        recommendations.summary ||
                        "Professionals were matched based on your child's recorded developmental needs.",
                    parentNote:
                        recommendations.guidance &&
                        recommendations.guidance.length > 0
                            ? recommendations.guidance.join(". ")
                            : "Educational guidance only. This does not diagnose a medical condition.",
                    recommendedTherapistTypes:
                        therapistTypes.length > 0
                            ? therapistTypes
                            : ["Pediatric Occupational Therapy", "Speech & Language Therapy"],
                    recommendedDoctorTypes:
                        doctorTypes.length > 0
                            ? doctorTypes
                            : ["Developmental Pediatrician", "Pediatric Neurologist"],
                },

                recommendations: {
                    summary:
                        recommendations.summary ||
                        "Professionals were matched using the child's profile.",

                    therapists:
                        validTherapists,

                    doctors:
                        validDoctors,

                    guidance:
                        recommendations.guidance ||
                        [],

                    disclaimer:
                        recommendations.disclaimer ||
                        "These recommendations are educational matching support and do not diagnose or replace professional evaluation.",
                },
            });
        } catch (error) {
            console.error(
                "Recommendation error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to generate recommendations.",
            });
        }
    };