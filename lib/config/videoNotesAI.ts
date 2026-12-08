import { GoogleGenerativeAI } from "@google/generative-ai";
import { videoNotesPrompt } from "@/lib/constants";
import { safetySettings } from "@/lib/constants";

const videoNotesAI = new GoogleGenerativeAI(process.env.GEMINI_VIDEO_NOTES_API_KEY || "");
const videoNotesModel = videoNotesAI.getGenerativeModel({
     model: "gemini-3.5-flash-lite", 
     systemInstruction: videoNotesPrompt,
     safetySettings: safetySettings,
    });

// Fallback when the main model is overloaded (503) or out of quota (429): separate model, separate quota.
const videoNotesFallbackModel = videoNotesAI.getGenerativeModel({
     model: "gemini-3.1-flash-lite",
     systemInstruction: videoNotesPrompt,
     safetySettings: safetySettings,
    });

    // Last resort: older model, lower free quota (20 RPD), but often up when the others are overloaded.
    const videoNotesLastModel = videoNotesAI.getGenerativeModel({
     model: "gemini-2.5-flash-lite",
     systemInstruction: videoNotesPrompt,
     safetySettings: safetySettings,
    });


export { videoNotesModel, videoNotesFallbackModel, videoNotesLastModel };