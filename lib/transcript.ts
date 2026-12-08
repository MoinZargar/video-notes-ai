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

const clean = (text: string): string => decodeEntities(text).replace(/\s+/g, " ").trim();

// Supadata works from cloud hosts (YouTube blocks Vercel's IPs for direct caption fetches).
// mode=native: only existing captions, 1 credit per video. AI-generated transcripts
// ("generate"/"auto") cost 2 credits per minute and would drain the free tier fast.
const fetchFromSupadata = async (videoId: string): Promise<string | null> => {
    const apiKey = process.env.SUPADATA_API_KEY;
    if (!apiKey) return null;

    const params = new URLSearchParams({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        text: "true",
        mode: "native",
    });
    const res = await fetch(`https://api.supadata.ai/v1/transcript?${params}`, {
        headers: { "x-api-key": apiKey },
        signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
        throw new Error(`Supadata ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const data = await res.json();
    const content = typeof data.content === "string"
        ? data.content
        : Array.isArray(data.content)
            ? data.content.map((s: { text: string }) => s.text).join(" ")
            : "";
    const text = clean(content);
    return text.length > 0 ? text : null;
};

// Direct fetch from YouTube: free, works locally, usually blocked on cloud hosts.
const fetchFromYoutube = async (videoId: string): Promise<string | null> => {
    const segments = await fetchTranscript(videoId);
    const text = segments.map((s) => clean(s.text)).filter(Boolean).join(" ");
    return text.length > 0 ? text : null;
};

// Returns the video's caption text, or null if no source could provide it.
export const getVideoTranscript = async (videoId: string): Promise<string | null> => {
    const sources = [
        { name: "Supadata", fn: fetchFromSupadata },
        { name: "YouTube", fn: fetchFromYoutube },
    ];
    for (const { name, fn } of sources) {
        try {
            const text = await fn(videoId);
            if (text) {
                console.log(`Transcript from ${name} for ${videoId}`);
                return text;
            }
        } catch (error: any) {
            console.log(`Transcript fetch via ${name} failed for ${videoId}:`, error?.message);
        }
    }
    return null;
};
