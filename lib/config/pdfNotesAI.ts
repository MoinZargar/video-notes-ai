import { GoogleAIFileManager } from "@google/generative-ai/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { pdfNotesPrompt } from "@/lib/constants";
import { safetySettings } from "@/lib/constants";

const pdfNotesAI = new GoogleGenerativeAI(process.env.GEMINI_PDF_NOTES_API_KEY || "");
const fileManager = new GoogleAIFileManager(process.env.GEMINI_PDF_NOTES_API_KEY || "");
const pdfNotesModel = pdfNotesAI.getGenerativeModel({ 
    model: "gemini-3.5-flash-lite",
    systemInstruction: pdfNotesPrompt,
    safetySettings: safetySettings,
});

// Fallback when the main model is overloaded (503) or out of quota (429): separate model, separate quota.
const pdfNotesFallbackModel = pdfNotesAI.getGenerativeModel({
    model: "gemini-3.1-flash-lite",
    systemInstruction: pdfNotesPrompt,
    safetySettings: safetySettings,
});

// Last resort: older model, lower free quota (20 RPD), but often up when the others are overloaded.
const pdfNotesLastModel = pdfNotesAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    systemInstruction: pdfNotesPrompt,
    safetySettings: safetySettings,
});


export { fileManager, pdfNotesModel, pdfNotesFallbackModel, pdfNotesLastModel };
