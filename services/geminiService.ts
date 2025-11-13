
import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";
import { Message } from '../types';
import { getKnowledgeBase, Language } from '../constants';

// As requested for your school project.
// In a real application, use environment variables to keep your key secure.
const API_KEY = "AIzaSyAIIKD-3YyX5GNtGT2Ofm9yasLrpNxIJKo";

const ai = new GoogleGenAI({ apiKey: API_KEY });

// --- Audio Utility Functions ---

export const decode = (base64: string): Uint8Array => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

export const encode = (bytes: Uint8Array): string => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
};

export const decodeAudioData = async (
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
};


// --- Gemini API Services ---

export const getChatResponse = async (userMessage: string, chatHistory: Message[], language: Language): Promise<string> => {
  if (!API_KEY) {
    return "Configuration Error: API key is missing from services/geminiService.ts.";
  }
  try {
    const model = 'gemini-2.5-flash';
    
    const historyPayload = chatHistory.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
    }));
    
    const contents = [...historyPayload, { role: 'user', parts: [{ text: userMessage }] }];

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: contents,
        config: {
            systemInstruction: getKnowledgeBase(language),
        }
    });

    return response.text;
  } catch (error) {
    console.error("Error getting chat response:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
        return "Authentication Error: The provided API key is not valid. Please check it in services/geminiService.ts.";
    }
    return "Sorry, I encountered an error. Please try again.";
  }
};

export const getTextToSpeech = async (text: string): Promise<string | null> => {
    if (!API_KEY) {
        console.error("API key is missing from services/geminiService.ts.");
        return null;
    }
    try {
        // Replace "KIIT" with a phonetically clearer version for the TTS model
        const modifiedText = text.replace(/KIIT/g, 'K I I T');

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: modifiedText }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
            return base64Audio;
        }
        return null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};

export { ai as genAI };
