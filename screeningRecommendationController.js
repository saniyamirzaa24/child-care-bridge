import User from "../models/User.js";
import Therapy from "../models/Therapy.js";
import Product from "../models/Product.js";

// ======================================================
// SCREENING RECOMMENDATIONS
// ======================================================

export const getScreeningRecommendations = async (req, res) => {
    try {
        const {
            therapistSpecialties = [],
            doctorSpecialties = [],
            productCategories = [],
        } = req.body;

        // --------------------------------------------------
        // NORMALIZE AI RESULTS
        // --------------------------------------------------

        const therapistKeywords = Array.isArray(therapistSpecialties)
            ? therapistSpecialties.filter(Boolean)
            : [];

        const doctorKeywords = Array.isArray(doctorSpecialties)
            ? doctorSpecialties.filter(Boolean)
            : [];

        const productKeywords = Array.isArray(productCategories)
            ? productCategories.filter(Boolean)
            : [];

        // --------------------------------------------------
        // THERAPIST / DOCTOR USERS
        //
        // Your project does not have separate Doctor.js
        // or Therapist.js models.
        //
        // They are handled through User.js.
        // --------------------------------------------------

        let professionals = [];

        if (therapistKeywords.length > 0 || doctorKeywords.length > 0) {
            const allKeywords = [
                ...therapistKeywords,
                ...doctorKeywords,
            ];

            const regexes = allKeywords.map(
                (keyword) =>
                    new RegExp(
                        keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                        "i"
                    )
            );

            professionals = await User.find({
                $or: [
                    { specialization: { $in: regexes } },
                    { specializations: { $in: regexes } },
                    { specialty: { $in: regexes } },
                    { profession: { $in: regexes } },
                    { role: { $in: ["therapist", "doctor"] } },
                ],
            })
                .select(
                    "-password -resetPasswordToken -resetPasswordExpires"
                )
                .limit(20)
                .lean();
        }

        // --------------------------------------------------
        // SEPARATE THERAPISTS AND DOCTORS
        // --------------------------------------------------

        const therapists = professionals.filter((person) => {
            const role = String(person.role || "").toLowerCase();

            return (
                role.includes("therapist") ||
                role.includes("therapy")
            );
        });

        const doctors = professionals.filter((person) => {
            const role = String(person.role || "").toLowerCase();

            return (
                role.includes("doctor") ||
                role.includes("physician")
            );
        });

        // --------------------------------------------------
        // PRODUCTS
        // --------------------------------------------------

        let products = [];

        if (productKeywords.length > 0) {
            const productRegexes = productKeywords.map(
                (keyword) =>
                    new RegExp(
                        keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                        "i"
                    )
            );

            products = await Product.find({
                $or: [
                    { name: { $in: productRegexes } },
                    { category: { $in: productRegexes } },
                    { description: { $in: productRegexes } },
                    { tags: { $in: productRegexes } },
                ],
            })
                .limit(12)
                .lean();
        }

        // --------------------------------------------------
        // RESPONSE
        // --------------------------------------------------

        res.status(200).json({
            success: true,

            recommendations: {
                therapists,
                doctors,
                products,
            },
        });
    } catch (error) {
        console.error(
            "SCREENING RECOMMENDATION ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to load screening recommendations",
            error: error.message,
        });
    }
};