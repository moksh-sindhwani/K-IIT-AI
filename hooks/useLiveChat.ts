import { useState, useRef, useCallback, Dispatch, SetStateAction } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Message } from '../types';
import { Language, getKnowledgeBase, UI_TEXT } from '../constants';
import { genAI, decode, encode, decodeAudioData } from '../services/geminiService';

interface LiveSession {
    sendRealtimeInput: (params: { media: Blob }) => void;
    close: () => void;
}

export const useLiveChat = (
    setMessages: Dispatch<SetStateAction<Message[]>>,
    language: Language
) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isBotSpeaking, setIsBotSpeaking] = useState(false);
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    const createBlob = (data: Float32Array): Blob => {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        return {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
        };
    };
    
    const parseSpecialTokens = (text: string) => {
        const linkRegex = /\[LINK:(.*?)\|(.*?)\]/g;
        const links: { text: string; url: string }[] = [];
        let cleanText = text;

        const matches = [...text.matchAll(linkRegex)];
        if (matches.length > 0) {
            matches.forEach(match => {
                links.push({ text: match[1], url: match[2] });
            });
            cleanText = text.replace(linkRegex, '').trim();
        }

        let videoUrl: string | undefined;
        if (cleanText.includes('[VIRTUAL_TOUR]')) {
            cleanText = UI_TEXT[language].virtualTourIntro;
            videoUrl = 'https://www.youtube.com/watch?v=W9kbDGXrSgI';
        }

        let mapUrl: string | undefined;
        if (cleanText.includes('[SHOW_MAP]')) {
            cleanText = UI_TEXT[language].mapIntro;
            mapUrl = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3499.992220942468!2d77.11283147514926!3d28.69050608021184!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d03ee4a172b0d%3A0x877ddac463677881!2sKIIT%20World%20School!5e0!3m2!1sen!2sus!4v1700000000000';
        }

        if (cleanText.includes('[BOOK_VISIT]')) {
            cleanText = UI_TEXT[language].bookVisitIntro;
            links.push({ text: 'Book a School Tour', url: 'https://www.kiitworld.in/inquiry-form/' });
        }

        if (cleanText.includes('[BROCHURE]')) {
            cleanText = UI_TEXT[language].brochureIntro;
            links.push({ text: 'Download Brochure', url: 'https://www.kiitworld.in/wp-content/uploads/2020/07/KIITWorldDel_EFlipBook_Dec22.pdf' });
        }
        
        return { cleanText, links, videoUrl, mapUrl };
    };


    const startSession = useCallback(async () => {
        setIsRecording(true);
        // Do not clear messages to persist history
        // setMessages([]); 

        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        nextStartTimeRef.current = 0;

        sessionPromiseRef.current = genAI.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: async () => {
                    try {
                        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        const source = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);

                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    } catch (err) {
                        console.error('Error getting user media:', err);
                        stopSession();
                    }
                },
                onmessage: async (message: LiveServerMessage) => {
                    // Handle user's transcribed audio
                    if (message.serverContent?.inputTranscription) {
                        const { text } = message.serverContent.inputTranscription;
                        setMessages(prev => {
                            const newMessages = [...prev];
                            let lastUserMessageIndex = -1;
                            for (let i = newMessages.length - 1; i >= 0; i--) {
                                if (newMessages[i].sender === 'user' && !newMessages[i].isFinal) {
                                    lastUserMessageIndex = i;
                                    break;
                                }
                            }

                            if (lastUserMessageIndex !== -1) {
                                newMessages[lastUserMessageIndex] = { ...newMessages[lastUserMessageIndex], text: newMessages[lastUserMessageIndex].text + text };
                                return newMessages;
                            } else {
                                return [...newMessages, { id: `user-${Date.now()}`, sender: 'user', text, isFinal: false }];
                            }
                        });
                    }

                    // Handle bot's transcribed audio
                    if (message.serverContent?.outputTranscription) {
                        const { text } = message.serverContent.outputTranscription;
                        setMessages(prev => {
                            const newMessages = [...prev];
                            let lastBotMessageIndex = -1;
                            for (let i = newMessages.length - 1; i >= 0; i--) {
                                if (newMessages[i].sender === 'bot' && !newMessages[i].isFinal) {
                                    lastBotMessageIndex = i;
                                    break;
                                }
                            }
                            
                            if (lastBotMessageIndex !== -1) {
                                newMessages[lastBotMessageIndex] = { 
                                    ...newMessages[lastBotMessageIndex], 
                                    text: newMessages[lastBotMessageIndex].text + text,
                                };
                                return newMessages;
                            } else {
                                return [...newMessages, { 
                                    id: `bot-${Date.now()}`, 
                                    sender: 'bot', 
                                    text: text, 
                                    isFinal: false 
                                }];
                            }
                        });
                    }

                    if (message.serverContent?.turnComplete) {
                        setMessages(prev => {
                             const newMessages = [...prev];

                             let lastUserMessageIndex = -1;
                             for (let i = newMessages.length - 1; i >= 0; i--) {
                                 if (newMessages[i].sender === 'user' && !newMessages[i].isFinal) {
                                     lastUserMessageIndex = i;
                                     break;
                                 }
                             }
                             if (lastUserMessageIndex !== -1) {
                                 newMessages[lastUserMessageIndex] = { ...newMessages[lastUserMessageIndex], isFinal: true };
                             }

                             let lastBotMessageIndex = -1;
                             for (let i = newMessages.length - 1; i >= 0; i--) {
                                 if (newMessages[i].sender === 'bot' && !newMessages[i].isFinal) {
                                     lastBotMessageIndex = i;
                                     break;
                                 }
                             }
                             if (lastBotMessageIndex !== -1) {
                                 const rawText = newMessages[lastBotMessageIndex].text;
                                 const { cleanText, links, videoUrl, mapUrl } = parseSpecialTokens(rawText);

                                 newMessages[lastBotMessageIndex] = { 
                                     ...newMessages[lastBotMessageIndex], 
                                     text: cleanText,
                                     links: links.length > 0 ? links : undefined,
                                     videoUrl,
                                     mapUrl,
                                     isFinal: true 
                                 };
                             }
                             return newMessages;
                        });
                    }

                    // Handle bot's audio playback
                    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (base64Audio) {
                        setIsBotSpeaking(true);
                        const ctx = outputAudioContextRef.current;
                        if (!ctx) return;
                        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                        const source = ctx.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(ctx.destination);
                        
                        source.onended = () => {
                            audioSourcesRef.current.delete(source);
                             if (audioSourcesRef.current.size === 0) {
                                setIsBotSpeaking(false);
                            }
                        };
                        
                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += audioBuffer.duration;
                        audioSourcesRef.current.add(source);
                    }

                    if (message.serverContent?.interrupted) {
                        audioSourcesRef.current.forEach(source => source.stop());
                        audioSourcesRef.current.clear();
                        nextStartTimeRef.current = 0;
                        setIsBotSpeaking(false);
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    setMessages(prev => [...prev, {id: 'error', sender: 'bot', text: 'Session error. Please try again.', isFinal: true}]);
                    stopSession();
                },
                onclose: () => {
                    console.log('Session closed.');
                },
            },
            config: {
                responseModalities: [Modality.AUDIO],
                outputAudioTranscription: {},
                inputAudioTranscription: {},
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                },
                systemInstruction: getKnowledgeBase(language, true),
            },
        });
    }, [setMessages, language]);

    const stopSession = useCallback(async () => {
        setIsRecording(false);
        
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            await inputAudioContextRef.current.close();
        }
        
        if (sessionPromiseRef.current) {
            try {
                const session = await sessionPromiseRef.current;
                session.close();
            } catch (e) {
                console.warn("Error closing session, it might have already been closed:", e);
            } finally {
                sessionPromiseRef.current = null;
            }
        }

        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        setIsBotSpeaking(false);
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            await outputAudioContextRef.current.close();
        }

    }, []);

    return { startSession, stopSession, isRecording, isBotSpeaking };
};