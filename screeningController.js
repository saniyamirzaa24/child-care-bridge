import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { GoogleGenAI } from "@google/genai";

import Child from "../models/Child.js";
import Screening from "../models/Screening.js";

// ======================================================
// GEMINI CONFIGURATION
// ======================================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();

const AI_MODEL =
    process.env.GEMINI_MODEL?.trim() ||
    "gemini-2.5-flash";

const ai = GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: GEMINI_API_KEY,
    })
    : null;

console.log("==============================================");
console.log("🧠 SCREENING AI CONFIGURATION");
console.log("==============================================");
console.log(
    "Gemini API Key:",
    GEMINI_API_KEY ? "FOUND" : "MISSING"
);
console.log("Gemini Model:", AI_MODEL);
console.log("==============================================");

// ======================================================
// CALCULATE AGE
// ======================================================

const calculateAge = (dob) => {
    if (!dob) {
        return null;
    }

    const birthDate = new Date(dob);

    if (Number.isNaN(birthDate.getTime())) {
        return null;
    }

    const today = new Date();

    let age =
        today.getFullYear() -
        birthDate.getFullYear();

    const monthDifference =
        today.getMonth() -
        birthDate.getMonth();

    if (
        monthDifference < 0 ||
        (
            monthDifference === 0 &&
            today.getDate() < birthDate.getDate()
        )
    ) {
        age--;
    }

    return Math.max(age, 0);
};

// ======================================================
// BUILD QUESTIONNAIRE TEXT
// ======================================================

const buildQuestionnaireText = (
    questionnaire = {}
) => {
    return `
Speech & Language:
${questionnaire.speech || "Not answered"}

Walking:
${questionnaire.walking || "Not answered"}

Social Interaction:
${questionnaire.socialInteraction || "Not answered"}

Eye Contact:
${questionnaire.eyeContact || "Not answered"}

Learning:
${questionnaire.learning || "Not answered"}

Behavior:
${questionnaire.behavior || "Not answered"}

Fine Motor Skills:
${questionnaire.fineMotor || "Not answered"}

Gross Motor Skills:
${questionnaire.grossMotor || "Not answered"}

Sensory Development:
${questionnaire.sensory || "Not answered"}
`;
};

// ======================================================
// AI SYSTEM INSTRUCTIONS
// ======================================================

const SYSTEM_PROMPT = `
You are CareBridge AI, an educational child-development
support assistant.

You are NOT a doctor.

This screening is NOT a medical diagnosis.

Never diagnose a child.

Never say that a child has:
- autism
- ADHD
- cerebral palsy
- Down syndrome
- developmental delay
- speech disorder
- neurological disorder
- any other medical condition.

Never use statements such as:
"Your child has..."
"This confirms..."
"This proves..."
"Definitely..."
"Certainly..."
"Diagnosis..."

Use cautious educational language instead.

Examples:
- "This may be worth monitoring."
- "The responses suggest an area that may benefit from support."
- "Consider discussing this with a qualified professional."
- "A professional evaluation may be helpful."

Analyze these educational areas:

1. Speech and language
2. Communication
3. Social interaction
4. Eye contact
5. Fine motor skills
6. Gross motor skills
7. Walking
8. Balance
9. Learning
10. Sensory development
11. Behavior

Use questionnaire responses as the primary source.

If an image is supplied:
- Only describe clearly observable features.
- Do not infer medical conditions from appearance.
- Do not diagnose from an image.

Recommend professional TYPES only.

Examples:
Speech Therapist
Occupational Therapist
Physiotherapist
Developmental Pediatrician
Pediatrician
Child Psychologist
Behavior Therapist
Audiologist
Special Educator

Recommend product CATEGORIES only.

Examples:
Speech Flash Cards
Speech Therapy Toys
Fine Motor Activity Kits
Sensory Toys
Balance Training Equipment
Gross Motor Activity Toys
Educational Learning Kits
Memory Games
Visual Learning Cards
Communication Boards

Provide safe educational activities that parents can
perform at home.

Do not recommend medication.

Do not recommend changing prescribed treatment.

If an emergency or potentially serious medical symptom is
described, advise the parent to seek appropriate medical
care immediately.

Always include this exact disclaimer:

"This screening is educational only and is not a medical diagnosis."

Return ONLY valid JSON.
`;

// ======================================================
// CLEAN GEMINI JSON
// ======================================================

const cleanJsonText = (text) => {
    if (!text) {
        return "";
    }

    return String(text)
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();
};

// ======================================================
// NORMALIZE AI RESULT
// ======================================================

const normalizeAIResult = (result = {}) => {
    const allowedLevels = [
        "LOW_CONCERN",
        "AREAS_TO_MONITOR",
        "FURTHER_SUPPORT",
    ];

    const overallLevel =
        allowedLevels.includes(
            result.overallLevel
        )
            ? result.overallLevel
            : "AREAS_TO_MONITOR";

    const concerns = Array.isArray(
        result.concerns
    )
        ? result.concerns
            .map((item) => ({
                area:
                    String(item?.area || "").trim(),

                level:
                    String(item?.level || "Monitor").trim(),

                explanation:
                    String(
                        item?.explanation || ""
                    ).trim(),
            }))
            .filter(
                (item) =>
                    item.area ||
                    item.explanation
            )
        : [];

    const strengths = Array.isArray(
        result.strengths
    )
        ? result.strengths
            .map((item) =>
                String(item || "").trim()
            )
            .filter(Boolean)
        : [];

    const homeActivities = Array.isArray(
        result.homeActivities
    )
        ? result.homeActivities
            .map((item) => ({
                title:
                    String(
                        item?.title || ""
                    ).trim(),

                description:
                    String(
                        item?.description || ""
                    ).trim(),

                area:
                    String(
                        item?.area || ""
                    ).trim(),
            }))
            .filter(
                (item) =>
                    item.title ||
                    item.description
            )
        : [];

    const professionalTypes = Array.isArray(
        result.professionalTypes
    )
        ? result.professionalTypes
            .map((item) =>
                String(item || "").trim()
            )
            .filter(Boolean)
        : [];

    const productCategories = Array.isArray(
        result.productCategories
    )
        ? result.productCategories
            .map((item) =>
                String(item || "").trim()
            )
            .filter(Boolean)
        : [];

    const parentGuidance = Array.isArray(
        result.parentGuidance
    )
        ? result.parentGuidance
            .map((item) =>
                String(item || "").trim()
            )
            .filter(Boolean)
        : [];

    return {
        summary:
            String(
                result.summary ||
                "The screening identified developmental areas that may be useful to monitor."
            ).trim(),

        overallLevel,

        concerns,

        strengths,

        homeActivities,

        professionalTypes,

        productCategories,

        parentGuidance,

        urgentAdvice:
            String(
                result.urgentAdvice || ""
            ).trim(),

        disclaimer:
            "This screening is educational only and is not a medical diagnosis.",
    };
};

// ======================================================
// CREATE SCREENING
// POST /api/screenings
// ======================================================

export const createScreening = async (
    req,
    res
) => {
    try {
        console.log("");
        console.log("==============================================");
        console.log("🧠 CREATE SCREENING REQUEST");
        console.log("==============================================");

        const {
            childId,
            questionnaire = {},
            imageData = null,
            imageName = null,
        } = req.body;

        // ==================================================
        // AUTHENTICATION
        // ==================================================

        if (!req.user || !req.user._id) {
            console.error(
                "❌ No authenticated user."
            );

            return res.status(401).json({
                success: false,
                message:
                    "Authentication required.",
            });
        }

        console.log(
            "Parent ID:",
            req.user._id.toString()
        );

        // ==================================================
        // CHILD ID
        // ==================================================

        if (!childId) {
            return res.status(400).json({
                success: false,
                message:
                    "Child ID is required.",
            });
        }

        if (
            !mongoose.Types.ObjectId.isValid(
                childId
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid child ID.",
            });
        }

        console.log(
            "Child ID:",
            childId
        );

        // ==================================================
        // GEMINI API KEY
        // ==================================================

        if (!GEMINI_API_KEY) {
            console.error(
                "❌ GEMINI_API_KEY is missing."
            );

            return res.status(500).json({
                success: false,
                message:
                    "Gemini API key is missing. Add GEMINI_API_KEY to server/.env and restart the server.",
            });
        }

        if (!ai) {
            console.error(
                "❌ Gemini client was not initialized."
            );

            return res.status(500).json({
                success: false,
                message:
                    "Gemini AI client could not be initialized.",
            });
        }

        console.log(
            "Gemini model:",
            AI_MODEL
        );

        // ==================================================
        // FIND CHILD
        // ==================================================

        const child =
            await Child.findOne({
                _id: childId,
                parent: req.user._id,
            });

        if (!child) {
            console.error(
                "❌ Child not found."
            );

            return res.status(404).json({
                success: false,
                message:
                    "Child not found or you do not have permission to access this child.",
            });
        }

        console.log(
            "✅ Child found:",
            child.name
        );

        // ==================================================
        // AGE
        // ==================================================

        const childAge =
            calculateAge(child.dob);

        console.log(
            "Child age:",
            childAge
        );

        // ==================================================
        // QUESTIONNAIRE
        // ==================================================

        const questionnaireText =
            buildQuestionnaireText(
                questionnaire
            );

        console.log(
            "✅ Questionnaire received."
        );

        // ==================================================
        // USER PROMPT
        // ==================================================

        const userPrompt = `
Perform an educational child-development screening.

CHILD INFORMATION

Name:
${child.name}

Age:
${childAge ?? "Unknown"}

Gender:
${child.gender || "Not specified"}

QUESTIONNAIRE

${questionnaireText}

TASK

Based primarily on the questionnaire:

1. Give a short educational summary.
2. Identify areas that may be worth monitoring.
3. Identify strengths.
4. Give safe home activities.
5. Recommend professional TYPES.
6. Recommend product CATEGORIES.
7. Give parent guidance.
8. Give urgent advice only if the information indicates
   a potentially serious or urgent issue.

Do not diagnose any medical condition.

Return valid JSON only.
`;

        // ==================================================
        // GEMINI CONTENT
        // ==================================================

        const parts = [
            {
                text:
                    SYSTEM_PROMPT +
                    "\n\n" +
                    userPrompt,
            },
        ];

        // ==================================================
        // OPTIONAL IMAGE
        // ==================================================

        let imageWasSent = false;

        if (
            imageData &&
            typeof imageData === "string" &&
            imageData.startsWith(
                "data:image/"
            )
        ) {
            const commaIndex =
                imageData.indexOf(",");

            if (commaIndex !== -1) {
                const header =
                    imageData.substring(
                        0,
                        commaIndex
                    );

                const base64Data =
                    imageData.substring(
                        commaIndex + 1
                    );

                const mimeMatch =
                    header.match(
                        /^data:(.*?);base64$/
                    );

                const mimeType =
                    mimeMatch?.[1] ||
                    "image/jpeg";

                // ------------------------------------------
                // Limit image size
                // ------------------------------------------

                const approxImageBytes =
                    Math.floor(
                        (base64Data.length * 3) /
                        4
                    );

                const MAX_IMAGE_BYTES =
                    5 * 1024 * 1024;

                if (
                    approxImageBytes >
                    MAX_IMAGE_BYTES
                ) {
                    return res.status(400).json({
                        success: false,
                        message:
                            "Image is too large. Please upload an image smaller than 5 MB.",
                    });
                }

                console.log(
                    "📷 Image attached:",
                    mimeType
                );

                console.log(
                    "Image size:",
                    Math.round(
                        approxImageBytes /
                        1024
                    ),
                    "KB"
                );

                parts.push({
                    inlineData: {
                        mimeType,
                        data: base64Data,
                    },
                });

                imageWasSent = true;
            }
        }

        console.log(
            "Image sent to Gemini:",
            imageWasSent ? "YES" : "NO"
        );

        // ==================================================
        // GEMINI REQUEST
        // ==================================================

        console.log("");
        console.log(
            "🤖 Sending request to Gemini..."
        );

        let response;

        try {
            response =
                await ai.models.generateContent({
                    model: AI_MODEL,

                    contents: [
                        {
                            role: "user",
                            parts,
                        },
                    ],

                    config: {
                        responseMimeType:
                            "application/json",

                        responseSchema: {
                            type: "OBJECT",

                            properties: {
                                summary: {
                                    type: "STRING",
                                },

                                overallLevel: {
                                    type: "STRING",

                                    enum: [
                                        "LOW_CONCERN",
                                        "AREAS_TO_MONITOR",
                                        "FURTHER_SUPPORT",
                                    ],
                                },

                                concerns: {
                                    type: "ARRAY",

                                    items: {
                                        type: "OBJECT",

                                        properties: {
                                            area: {
                                                type: "STRING",
                                            },

                                            level: {
                                                type: "STRING",
                                            },

                                            explanation: {
                                                type: "STRING",
                                            },
                                        },

                                        required: [
                                            "area",
                                            "level",
                                            "explanation",
                                        ],
                                    },
                                },

                                strengths: {
                                    type: "ARRAY",

                                    items: {
                                        type: "STRING",
                                    },
                                },

                                homeActivities: {
                                    type: "ARRAY",

                                    items: {
                                        type: "OBJECT",

                                        properties: {
                                            title: {
                                                type: "STRING",
                                            },

                                            description: {
                                                type: "STRING",
                                            },

                                            area: {
                                                type: "STRING",
                                            },
                                        },

                                        required: [
                                            "title",
                                            "description",
                                            "area",
                                        ],
                                    },
                                },

                                professionalTypes: {
                                    type: "ARRAY",

                                    items: {
                                        type: "STRING",
                                    },
                                },

                                productCategories: {
                                    type: "ARRAY",

                                    items: {
                                        type: "STRING",
                                    },
                                },

                                parentGuidance: {
                                    type: "ARRAY",

                                    items: {
                                        type: "STRING",
                                    },
                                },

                                urgentAdvice: {
                                    type: "STRING",
                                },

                                disclaimer: {
                                    type: "STRING",
                                },
                            },

                            required: [
                                "summary",
                                "overallLevel",
                                "concerns",
                                "strengths",
                                "homeActivities",
                                "professionalTypes",
                                "productCategories",
                                "parentGuidance",
                                "urgentAdvice",
                                "disclaimer",
                            ],
                        },
                    },
                });

            console.log(
                "✅ Gemini request completed."
            );

        } catch (geminiError) {
            console.error("");
            console.error(
                "=============================================="
            );
            console.error(
                "❌ GEMINI API ERROR"
            );
            console.error(
                "=============================================="
            );

            console.error(
                "Message:",
                geminiError?.message
            );

            console.error(
                "Status:",
                geminiError?.status
            );

            console.error(
                "Code:",
                geminiError?.code
            );

            console.error(
                "Name:",
                geminiError?.name
            );

            console.error(
                "Details:",
                geminiError?.details
            );

            console.error(
                "=============================================="
            );

            const errorMessage =
                String(
                    geminiError?.message || ""
                ).toLowerCase();

            // ----------------------------------------------
            // INVALID API KEY
            // ----------------------------------------------

            if (
                errorMessage.includes(
                    "api key"
                ) ||
                errorMessage.includes(
                    "invalid argument"
                ) ||
                errorMessage.includes(
                    "unauthorized"
                ) ||
                errorMessage.includes(
                    "authentication"
                ) ||
                errorMessage.includes(
                    "permission denied"
                )
            ) {
                return res.status(502).json({
                    success: false,
                    message:
                        "Gemini API authentication failed. Check that GEMINI_API_KEY in server/.env is valid.",
                });
            }

            // ----------------------------------------------
            // QUOTA / RATE LIMIT
            // ----------------------------------------------

            if (
                errorMessage.includes(
                    "quota"
                ) ||
                errorMessage.includes(
                    "resource exhausted"
                ) ||
                errorMessage.includes(
                    "rate limit"
                ) ||
                errorMessage.includes(
                    "429"
                )
            ) {
                return res.status(429).json({
                    success: false,
                    message:
                        "Gemini API quota or rate limit was reached. Please wait and try again.",
                });
            }

            // ----------------------------------------------
            // MODEL ERROR
            // ----------------------------------------------

            if (
                errorMessage.includes(
                    "model"
                ) &&
                (
                    errorMessage.includes(
                        "not found"
                    ) ||
                    errorMessage.includes(
                        "unsupported"
                    ) ||
                    errorMessage.includes(
                        "invalid"
                    )
                )
            ) {
                return res.status(502).json({
                    success: false,
                    message:
                        `Gemini model "${AI_MODEL}" could not be used. Check GEMINI_MODEL in server/.env.`,
                });
            }

            // ----------------------------------------------
            // CONTENT / REQUEST ERROR
            // ----------------------------------------------

            if (
                errorMessage.includes(
                    "request"
                ) ||
                errorMessage.includes(
                    "content"
                ) ||
                errorMessage.includes(
                    "schema"
                ) ||
                errorMessage.includes(
                    "invalid"
                )
            ) {
                return res.status(502).json({
                    success: false,
                    message:
                        "Gemini rejected the screening request. Check the server terminal for the exact Gemini error.",
                });
            }

            // ----------------------------------------------
            // UNKNOWN GEMINI ERROR
            // ----------------------------------------------

            return res.status(502).json({
                success: false,
                message:
                    "Gemini AI request failed. Check the server terminal for the exact error.",
            });
        }

        // ==================================================
        // EXTRACT RESPONSE TEXT
        // ==================================================

        const outputText =
            typeof response?.text === "string"
                ? response.text
                : "";

        console.log(
            "Gemini output length:",
            outputText.length
        );

        if (!outputText.trim()) {
            console.error(
                "❌ Gemini returned empty output."
            );

            return res.status(502).json({
                success: false,
                message:
                    "Gemini returned an empty screening result.",
            });
        }

        // ==================================================
        // CLEAN RESPONSE
        // ==================================================

        const cleanedOutput =
            cleanJsonText(outputText);

        console.log(
            "Gemini JSON received successfully."
        );

        // ==================================================
        // PARSE JSON
        // ==================================================

        let parsedResult;

        try {
            parsedResult =
                JSON.parse(
                    cleanedOutput
                );
        } catch (parseError) {
            console.error("");
            console.error(
                "=============================================="
            );
            console.error(
                "❌ GEMINI JSON PARSE ERROR"
            );
            console.error(
                "=============================================="
            );

            console.error(
                "Parse error:",
                parseError.message
            );

            console.error(
                "Raw Gemini response:"
            );

            console.error(
                cleanedOutput
            );

            console.error(
                "=============================================="
            );

            return res.status(502).json({
                success: false,
                message:
                    "Gemini returned an invalid screening result.",
            });
        }

        // ==================================================
        // NORMALIZE
        // ==================================================

        const aiResult =
            normalizeAIResult(
                parsedResult
            );

        // ==================================================
        // SAVE SCREENING
        // ==================================================

        console.log("");
        console.log(
            "💾 Saving screening to MongoDB..."
        );

        /*
         * Do NOT permanently save a large Base64 image
         * inside MongoDB unless you specifically need it.
         *
         * The image is already sent to Gemini.
         *
         * Saving large Base64 strings can make MongoDB
         * documents unnecessarily large.
         */

        const savedImageData = null;

        const screening =
            await Screening.create({
                parent:
                    req.user._id,

                child:
                    child._id,

                childSnapshot: {
                    name:
                        child.name,

                    age:
                        childAge,

                    gender:
                        child.gender || "",
                },

                questionnaire: {
                    speech:
                        questionnaire.speech ||
                        "",

                    walking:
                        questionnaire.walking ||
                        "",

                    socialInteraction:
                        questionnaire.socialInteraction ||
                        "",

                    eyeContact:
                        questionnaire.eyeContact ||
                        "",

                    learning:
                        questionnaire.learning ||
                        "",

                    behavior:
                        questionnaire.behavior ||
                        "",

                    fineMotor:
                        questionnaire.fineMotor ||
                        "",

                    grossMotor:
                        questionnaire.grossMotor ||
                        "",

                    sensory:
                        questionnaire.sensory ||
                        "",
                },

                media: {
                    imageData:
                        savedImageData,

                    imageName:
                        imageName || null,
                },

                aiResult,

                aiModel:
                    AI_MODEL,

                status:
                    "completed",
            });

        console.log(
            "=============================================="
        );

        console.log(
            "✅ SCREENING COMPLETED"
        );

        console.log(
            "Screening ID:",
            screening._id.toString()
        );

        console.log(
            "=============================================="
        );

        console.log("");

        // ==================================================
        // SUCCESS
        // ==================================================

        return res.status(201).json({
            success: true,

            message:
                "AI screening completed successfully.",

            screening,
        });

    } 
    catch (error) {
        console.error("");
        console.error(
            "=============================================="
        );

        console.error(
            "❌ SCREENING CONTROLLER ERROR"
        );

        console.error(
            "=============================================="
        );

        console.error(
            "Message:",
            error?.message
        );

        console.error(
            "Name:",
            error?.name
        );

        console.error(
            "Stack:",
            error?.stack
        );

        console.error(
            "=============================================="
        );

        return res.status(500).json({
            success: false,

            message:
                error?.message ||
                "AI screening failed.",
        });
    }
};

// ======================================================
// GET SCREENING HISTORY
// GET /api/screenings
// ======================================================

export const getMyScreenings = async (
    req,
    res
) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message:
                    "Authentication required.",
            });
        }

        const screenings =
            await Screening.find({
                parent:
                    req.user._id,
            })
                .populate(
                    "child",
                    "name dob gender"
                )
                .sort({
                    createdAt: -1,
                });

        return res.status(200).json({
            success: true,

            count:
                screenings.length,

            screenings,
        });

    } catch (error) {
        console.error(
            "GET SCREENINGS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Failed to load screening history.",
        });
    }
};

// ======================================================
// GET SCREENING BY ID
// GET /api/screenings/:id
// ======================================================

export const getScreeningById = async (
    req,
    res
) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message:
                    "Authentication required.",
            });
        }

        const { id } =
            req.params;

        if (
            !mongoose.Types.ObjectId.isValid(
                id
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid screening ID.",
            });
        }

        const screening =
            await Screening.findOne({
                _id: id,

                parent:
                    req.user._id,
            }).populate(
                "child",
                "name dob gender height weight"
            );

        if (!screening) {
            return res.status(404).json({
                success: false,
                message:
                    "Screening not found.",
            });
        }

        return res.status(200).json({
            success: true,

            screening,
        });

    } catch (error) {
        console.error(
            "GET SCREENING ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Failed to load screening.",
        });
    }
};