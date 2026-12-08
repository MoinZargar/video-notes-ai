import { chatModel, chatFallbackModel, chatLastModel, generationConfig } from "@/lib/config/chatAI";
import { ChatMessage } from "@/types/chat";
import { generateWithFallback, geminiBusyMessage } from "@/lib/gemini";

export const chatBot = async (message: string, history: ChatMessage[]): Promise<string> => {
    try {
        // Same as chatSession.sendMessage: full history plus the new user message
        const result = await generateWithFallback([chatModel, chatFallbackModel, chatLastModel], {
            contents: [
                ...history,
                { role: "user", parts: [{ text: message }] },
            ],
            generationConfig,
        })
        if (!result.response.text()) {
            throw new Error("Something went wrong while generating response")
        }
        return result.response.text();
    } catch (error: any) {
        console.log(error.stack)
        console.log(error?.response?.data?.message)
        throw new Error(geminiBusyMessage(error) || "Something went wrong while generating response")
    }
}
