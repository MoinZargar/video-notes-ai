import  {GoogleGenerativeAI, HarmCategory, HarmBlockThreshold,} from "@google/generative-ai";
import { chatPrompt } from "../constants";
import { safetySettings } from "@/lib/constants";

  const apiKey = process.env.GEMINI_CHAT_API_KEY;
  const chatAI = new GoogleGenerativeAI(apiKey || "");

  const chatModel = chatAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    systemInstruction:chatPrompt,
    safetySettings:safetySettings,
  
  });
  
  // Fallback when the main model is overloaded (503) or out of quota (429): separate model, separate quota.
  const chatFallbackModel = chatAI.getGenerativeModel({
    model: "gemini-3.1-flash-lite",
    systemInstruction:chatPrompt,
    safetySettings:safetySettings,
  });

  // Last resort: older model, lower free quota (20 RPD), but often up when the others are overloaded.
  const chatLastModel = chatAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    systemInstruction:chatPrompt,
    safetySettings:safetySettings,
  });


  const generationConfig = {
    temperature: 1,
    topP: 0.95,
    topK: 64,
    maxOutputTokens: 8192,
    responseMimeType: "text/plain",
  };
  
export { chatModel, chatFallbackModel, chatLastModel, generationConfig };