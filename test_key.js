import { GoogleGenAI } from "@google/genai";

console.log("GEMINI_API_KEY length:", process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.length : "undefined");
console.log("GEMINI_API_KEY starts with:", process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.substring(0, 5) : "undefined");

try {
    const ai = new GoogleGenAI();
    console.log("SDK initialized without passing key explicitely");
} catch(e) {
    console.error("Failed to initialize:", e.message);
}
