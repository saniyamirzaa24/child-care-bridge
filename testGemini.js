import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("❌ GEMINI_API_KEY is missing");
    process.exit(1);
}

const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

console.log("=================================");
console.log("Gemini Connection Test");
console.log("=================================");
console.log("API Key:", apiKey ? "FOUND" : "MISSING");
console.log("Model:", model);

try {
    const ai = new GoogleGenAI({
        apiKey,
    });

    const response = await ai.models.generateContent({
        model,
        contents: "Reply with exactly: OK",
    });

    console.log("=================================");
    console.log("✅ GEMINI WORKING");
    console.log("Response:", response.text);
    console.log("=================================");

} catch (error) {
    console.log("=================================");
    console.log("❌ GEMINI TEST FAILED");
    console.log("=================================");

    console.log("Message:", error?.message);
    console.log("Status:", error?.status);
    console.log("Code:", error?.code);
    console.log("Name:", error?.name);

    if (error?.response) {
        console.log("Response:", error.response);
    }

    if (error?.error) {
        console.log("Error:", error.error);
    }

    console.log("Full error:");
    console.dir(error, { depth: 10 });
}