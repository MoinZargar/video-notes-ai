import { GenerativeModel, GenerateContentRequest, Part } from "@google/generative-ai";

type GenerateInput = string | Array<string | Part> | GenerateContentRequest;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 500/503: Google-side overload, usually clears within seconds, so retry the same model.
// 429: this model's quota is used up; retrying won't help, but another model has its own quota.
const isOverloaded = (error: any) => [500, 503].includes(error?.status);
const isRateLimited = (error: any) => error?.status === 429;

// Tries each model in order. Retries a model once on overload, then moves to the next one.
export const generateWithFallback = async (models: GenerativeModel[], input: GenerateInput) => {
    let lastError: any;
    for (const model of models) {
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                return await model.generateContent(input);
            } catch (error: any) {
                lastError = error;
                console.log(`Gemini ${model.model} attempt ${attempt + 1} failed: ${error?.status} ${error?.message?.slice(0, 150)}`);
                if (isOverloaded(error) && attempt === 0) {
                    await sleep(2000);
                    continue;
                }
                if (isOverloaded(error) || isRateLimited(error)) break; // try next model
                throw error; // not retryable (bad request, safety block, too long...)
            }
        }
    }
    throw lastError;
};

// Message for the user when Gemini is overloaded or out of quota; null for other errors.
export const geminiBusyMessage = (error: any): string | null => {
    if (isOverloaded(error)) return "AI service is busy right now. Please try again in a minute.";
    if (isRateLimited(error) || error?.message?.includes("quota")) return "API quota exceeded. Please try again later.";
    return null;
};
