
import { videoNotesModel, videoNotesFallbackModel, videoNotesLastModel } from "@/lib/config/videoNotesAI";
import { generateWithFallback, geminiBusyMessage } from "./gemini";
import { fileManager, pdfNotesModel, pdfNotesFallbackModel, pdfNotesLastModel } from "./config/pdfNotesAI";
import { getYouTubeVideoId } from "@/lib/videoId";
import { transcriptPrompt } from "./constants";
import { getVideoTranscript } from "./transcript";

export const generateNotesFromVideo = async (videoUrl: string): Promise<string> => {
    try {
        // Extract video ID and construct full YouTube URL
        const videoId = getYouTubeVideoId(videoUrl);
        const fullVideoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        
        console.log(`Generating notes from video: ${videoId}`);
        console.log("yt video url:", fullVideoUrl);
        
        // Prefer the transcript: ~70x fewer tokens than sending the video,
        // which keeps long videos under the free tier's 250K TPM limit.
        const transcript = await getVideoTranscript(videoId);

        let result;
        if (transcript) {
            console.log(`Using transcript (${transcript.length} characters)`);
            result = await generateWithFallback([videoNotesModel, videoNotesFallbackModel, videoNotesLastModel],
                `The following is the full transcript of the YouTube video ${fullVideoUrl}. Generate the notes from this transcript. The transcript may be in Hindi or another language (possibly in Devanagari script); always write the notes in English.\n\nTRANSCRIPT:\n${transcript}`
            );
        } else {
            // No captions available: fall back to sending the video itself
            console.log("No transcript available, falling back to video input");
            result = await generateWithFallback([videoNotesModel, videoNotesFallbackModel, videoNotesLastModel],
            [
                {
                    fileData: {
                    fileUri: fullVideoUrl,
                    mimeType: "text/plain",
                    },
                },
            ]);
        }
        const notes = result.response.text();
        
        if (!notes || notes.trim().length === 0) {
            throw new Error("Failed to generate notes from video");
        }
        
        console.log(`Successfully generated notes (${notes.length} characters)`);
        
        return notes;
        
    } catch (error: any) {
        console.log("Error generating notes:", error.stack);
        
        
        if (error.message?.includes('API key')) {
            throw new Error('API key is not configured properly');
        }
        
        const busyMessage = geminiBusyMessage(error);
        if (busyMessage) {
            throw new Error(busyMessage);
        }
        
        if (error.message?.includes('SAFETY')) {
            throw new Error('Video content was blocked by safety filters');
        }
        
        if (error.message?.includes('token count exceeds')) {
            throw new Error('Video is too long. Please try a shorter video.');
        }
        
        if (error.errorDetails?.[0]?.message) {
            console.log("error details:", error.errorDetails[0].message);
        }
        
        throw new Error("Something went wrong while processing video");
    }
}

export const generateNotesFromPDF= async (fileUrl: string):Promise<string>  => {
    try {

        const pdfResp = await fetch(fileUrl)
            .then((response) => response.arrayBuffer());

            const result = await generateWithFallback([pdfNotesModel, pdfNotesFallbackModel, pdfNotesLastModel], [
                {
                    inlineData: {
                        data: Buffer.from(pdfResp).toString("base64"),
                        mimeType: "application/pdf",
                    },
                },
                'Please generate notes from the given pdf file according to the system instruction',
            ]);
            const notes = result.response.text();
            return notes;

    } catch (error: any) {
        console.log("error", error.stack)
        throw new Error(geminiBusyMessage(error) || "Something went wrong while processing pdf")
    }
}
