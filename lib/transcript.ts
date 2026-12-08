import { fetchTranscript } from "youtube-transcript-plus";

// Captions come HTML-encoded, sometimes twice (e.g. "&amp;#39;").
const decodeEntities = (text: string): string => {
    let out = text;
    for (let i = 0; i < 2; i++) {
        out = out
            .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
            .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&amp;/g, "&");
    }
    return out;
};

// Returns the video's caption text, or null if YouTube has no captions or blocks the request.
export const getVideoTranscript = async (videoId: string): Promise<string | null> => {
    try {
        const segments = await fetchTranscript(videoId);
        const text = segments
            .map((s) => decodeEntities(s.text).replace(/\s+/g, " ").trim())
            .filter(Boolean)
            .join(" ");
        return text.length > 0 ? text : null;
    } catch (error: any) {
        console.log(`Transcript fetch failed for ${videoId}:`, error?.message);
        return null;
    }
};
