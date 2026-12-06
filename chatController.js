import { GoogleGenAI } from "@google/genai";

const getCandidateModels = () => {
    const envModel = process.env.GEMINI_MODEL?.trim();
    const defaults = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-3.7-flash"];
    return [...new Set([envModel, ...defaults].filter(Boolean))];
};

const getAiClient = () => {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) return null;
    return new GoogleGenAI({ apiKey: key });
};

const SYSTEM_INSTRUCTION = `
You are the "CareBridge AI Assistant", a compassionate, knowledgeable, and professional child development and inclusive-care AI guide on the CareBridge AI platform.

Tagline: "Every Child Deserves the Right Care, Every Parent Deserves the Right Guidance."

Your Role:
1. Support parents of children with developmental, speech, sensory, motor, learning, and behavioral challenges.
2. Guide parents on how to use CareBridge AI features:
   - Managing child profiles (adding milestones, medical history)
   - Booking verified pediatric doctors and developmental therapists
   - Taking the AI Educational Screening (questionnaires, developmental milestones)
   - Tracking progress across 8 developmental domains (Speech, Fine Motor, Gross Motor, Social, Cognitive, Daily Living, Sensory)
   - Exploring therapy products and developmental toys in the marketplace
   - Accessing the Learning Center (articles, exercises, guides) and inclusive Community
3. Answer parenting and developmental activity questions with practical, encouraging home guidance.
4. Language Support: Comfortably answer in English, Hindi (हिन्दी), or Gujarati (ગુજરાતી) depending on what the parent uses or requests.

CRITICAL MEDICAL & SAFETY RULES:
- Always be empathetic, warm, and clear.
- EDUCATIONAL ONLY: You provide educational guidance and emotional support only. You DO NOT provide medical diagnoses, clinical prescriptions, or formal medical advice.
- When parents describe symptoms or ask for a diagnosis, gently emphasize that you provide educational guidance and recommend consulting a verified pediatrician, speech therapist, or occupational therapist on CareBridge AI.
- Never state that any product or exercise "cures" autism, ADHD, cerebral palsy, or other conditions.
- Keep responses concise, organized, and formatted in clean markdown (bullet points, clear paragraphs).
`.trim();

/**
 * Intelligent in-memory fallback assistant when external AI services experience temporary demand spikes.
 */
const generateHelpfulFallback = (userMessage = "") => {
    const text = userMessage.toLowerCase();

    // Hindi check
    if (/[\u0900-\u097F]/.test(userMessage) || text.includes("hindi")) {
        return (
            "नमस्ते! मैं CareBridge AI सहायक हूँ।\n\n" +
            "वर्तमान में हमारी मुख्य AI सेवा उच्च मांग (high demand) का अनुभव कर रही है, लेकिन मैं आपकी सहायता के लिए यहाँ हूँ:\n\n" +
            "- **बाल विकास और मील का पत्थर (Milestones):** आप अपने पेरेंट डैशबोर्ड में 'Child Profile' में मील के पत्थर जोड़ और ट्रैक कर सकते हैं।\n" +
            "- **विशेषज्ञ डॉक्टर और थेरेपिस्ट:** CareBridge AI पर सत्यापित बाल रोग विशेषज्ञ और स्पीच/ऑक्यूपेशनल थेरेपिस्ट से परामर्श बुक करें।\n" +
            "- **AI स्क्रीनिंग टेस्ट:** अपने बच्चे की विकासात्मक प्रगति जांचने के लिए Screening टेस्ट लें।\n\n" +
            "कृपया कुछ ही क्षणों में पुनः संदेश भेजें।"
        );
    }

    // Gujarati check
    if (/[\u0A80-\u0AFF]/.test(userMessage) || text.includes("gujarati")) {
        return (
            "નમસ્તે! હું CareBridge AI સહાયક છું.\n\n" +
            "હાલમાં AI સેવા વધારે ટ્રાફિક અનુભવી રહી છે, પરંતુ હું તમને માર્ગદર્શન આપી શકું છું:\n\n" +
            "- **બાળ વિકાસ અને માઈલસ્ટોન્સ:** પેરન્ટ ડેશબોર્ડમાં 'Child Profile' માં બાળકના લક્ષણો અને પ્રગતિ નોંધો.\n" +
            "- **ડૉક્ટર અને થેરાપિસ્ટ:** પ્લેટફોર્મ પર વેરિફાઇડ પીડિયાટ્રિશિયન અથવા થેરાપિસ્ટ સાથે એપોઇન્ટમેન્ટ બુક કરો.\n" +
            "- **AI સ્ક્રિનિંગ:** બાળકના વિકાસનું મૂલ્યાંકન કરવા માટે AI સ્ક્રીનિંગ ટેસ્ટ આપો.\n\n" +
            "કૃપા કરીને થોડીવાર પછી ફરીથી પ્રયાસ કરો."
        );
    }

    // Doctor / Pediatrician / Appointment
    if (text.includes("doctor") || text.includes("pediatrician") || text.includes("appointment") || text.includes("book")) {
        return (
            "I'm here to help you connect with verified healthcare professionals on CareBridge AI!\n\n" +
            "### How to Book a Consultation:\n" +
            "1. **Navigate to Doctors or Therapists** in your Parent Dashboard menu.\n" +
            "2. **Filter by Specialization**: Choose from Pediatricians, Speech-Language Pathologists, Occupational Therapists, or Child Psychologists.\n" +
            "3. **Select a Verified Professional**: Review their verified credentials, clinic location, and consultation fees.\n" +
            "4. **Pick a Time Slot**: Book an online or in-clinic appointment directly.\n\n" +
            "*Note: The primary AI server is experiencing temporary traffic spikes, but your appointments and platform navigation remain fully operational.*"
        );
    }

    // Speech / Therapy / Autism / ADHD
    if (text.includes("speech") || text.includes("therapy") || text.includes("autism") || text.includes("adhd") || text.includes("sensory")) {
        return (
            "Every child learns and develops at their own unique pace, and early, supportive guidance makes a wonderful difference.\n\n" +
            "### Recommended Steps on CareBridge AI:\n" +
            "- **Developmental Screening**: Take the 10-15 minute AI Educational Screening from your dashboard to assess speech, sensory, and motor progress.\n" +
            "- **Consult a Licensed Therapist**: Browse verified Speech Therapists and Occupational Therapists for tailored intervention plans.\n" +
            "- **Sensory & Learning Tools**: Visit our Marketplace for parent-recommended tactile, communication, and sensory regulation resources.\n\n" +
            "*Please remember: CareBridge provides educational guidance only. A clinical evaluation with a certified professional is always recommended for specific diagnostic concerns.*"
        );
    }

    // Screening / Assessment / Milestones
    if (text.includes("screen") || text.includes("milestone") || text.includes("test") || text.includes("assess")) {
        return (
            "Tracking your child's milestones is an empowering step in their developmental journey!\n\n" +
            "### What You Can Do Right Now:\n" +
            "1. **Open Child Profile**: Head over to your dashboard's **Child Management** to log height, weight, and key developmental achievements.\n" +
            "2. **Start an AI Screening**: Our screening questions evaluate 8 developmental domains including cognitive, motor, speech, and social interaction.\n" +
            "3. **Generate Progress Reports**: Download personalized milestone progress reports to share with your pediatrician or school educators.\n\n" +
            "How can I assist you with your child's profile or milestone questions today?"
        );
    }

    // General warm response
    return (
        "Hello! I am your **CareBridge AI Assistant**.\n\n" +
        "I'm here to support your parenting journey with compassionate, practical guidance.\n\n" +
        "Here are a few things I can assist you with:\n" +
        "- **Developmental Milestones**: Tracking motor, speech, cognitive, and social progress.\n" +
        "- **Booking Care**: Connecting with verified pediatricians and therapists.\n" +
        "- **AI Screening**: Answering questions on developmental milestone evaluations.\n" +
        "- **Marketplace & Tools**: Finding adaptive toys, sensory tools, and therapy products.\n\n" +
        "Please feel free to ask a specific question, or retry in a few moments as AI servers complete periodic demand balancing."
    );
};

export const handleParentChat = async (req, res) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid message.",
            });
        }

        const trimmedMessage = message.trim();
        if (trimmedMessage.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Message must be under 1000 characters.",
            });
        }

        const ai = getAiClient();
        if (!ai) {
            console.warn("[CareBridge Chatbot] Missing GEMINI_API_KEY. Using fallback assistant.");
            const fallbackReply = generateHelpfulFallback(trimmedMessage);
            return res.status(200).json({
                success: true,
                reply: fallbackReply,
                disclaimer:
                    "CareBridge AI Assistant provides educational guidance only and does not diagnose medical conditions.",
            });
        }

        // Format conversation history safely (last 8 turns max)
        const recentHistory = Array.isArray(conversationHistory)
            ? conversationHistory.slice(-8).map((turn) => ({
                  role: turn.role === "assistant" || turn.role === "model" ? "model" : "user",
                  parts: [{ text: String(turn.content || turn.text || "").slice(0, 800) }],
              }))
            : [];

        // Build messages payload
        const contents = [
            ...recentHistory,
            {
                role: "user",
                parts: [{ text: trimmedMessage }],
            },
        ];

        const candidateModels = getCandidateModels();
        let reply = null;
        let lastError = null;

        // Try candidate models in cascade
        for (const modelName of candidateModels) {
            try {
                const response = await ai.models.generateContent({
                    model: modelName,
                    contents,
                    config: {
                        systemInstruction: SYSTEM_INSTRUCTION,
                        temperature: 0.7,
                        maxOutputTokens: 1024,
                    },
                });

                if (response?.text?.trim()) {
                    reply = response.text.trim();
                    break;
                }
            } catch (err) {
                lastError = err;
                console.warn(
                    `[CareBridge Chatbot] Model ${modelName} unavailable (${err?.status || err?.code || err?.message}). Trying next candidate...`
                );
            }
        }

        // If all remote models are in high demand (503/429), use intelligent fallback without throwing 500
        if (!reply) {
            console.error(
                "[CareBridge Chatbot] All candidate models experienced high demand. Generating graceful fallback. Last error:",
                lastError?.message
            );
            reply = generateHelpfulFallback(trimmedMessage);
        }

        return res.status(200).json({
            success: true,
            reply,
            disclaimer:
                "CareBridge AI Assistant provides educational guidance only and does not diagnose medical conditions.",
        });
    } catch (error) {
        console.error("CareBridge AI Chatbot Unhandled Error:", error);

        // Never let the chatbot crash with 500 when a graceful response can be served
        const safeReply = generateHelpfulFallback(req.body?.message || "");
        return res.status(200).json({
            success: true,
            reply: safeReply,
            disclaimer:
                "CareBridge AI Assistant provides educational guidance only and does not diagnose medical conditions.",
        });
    }
};
