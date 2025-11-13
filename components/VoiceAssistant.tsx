

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLiveChat } from '../hooks/useLiveChat';
import { Message } from '../types';
import ChatMessage from './ChatMessage';
import MicrophoneIcon from './icons/MicrophoneIcon';
import { Language } from '../constants';

interface VoiceAssistantProps {
    language: Language;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ language }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const { startSession, stopSession, isRecording, isBotSpeaking } = useLiveChat(setMessages, language);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    // Cleanup session on component unmount
    useEffect(() => {
        return () => {
            if (isRecording) {
                stopSession();
            }
        };
    }, [isRecording, stopSession]);

    const handleRateMessage = useCallback((messageId: string, rating: number) => {
        setMessages(prevMessages => {
            const updatedMessages = prevMessages.map(msg =>
                msg.id === messageId ? { ...msg, rating } : msg
            );

            const messageToRate = updatedMessages.find(msg => msg.id === messageId);
            if (messageToRate) {
                try {
                    const ratings = JSON.parse(localStorage.getItem('kiit-chat-ratings') || '[]');
                    const newRating = {
                        messageId: messageToRate.id,
                        messageText: messageToRate.text,
                        rating: rating,
                        timestamp: new Date().toISOString(),
                        language: language
                    };
                    const existingRatingIndex = ratings.findIndex((r: any) => r.messageId === messageId);
                    if (existingRatingIndex > -1) {
                        ratings[existingRatingIndex] = newRating;
                    } else {
                        ratings.push(newRating);
                    }
                    localStorage.setItem('kiit-chat-ratings', JSON.stringify(ratings));
                } catch(e) {
                    console.error("Failed to save rating to local storage", e);
                }
            }
            return updatedMessages;
        });
    }, [language]);

    const getStatusText = () => {
        if (isRecording && isBotSpeaking) return "I'm speaking, but you can interrupt me...";
        if (isBotSpeaking) return "Speaking...";
        if (isRecording) return "Listening...";
        return "Tap the microphone to start";
    };

    return (
        <div className="w-full h-full flex flex-col bg-white rounded-b-lg">
            <div className="flex-grow p-6 overflow-y-auto custom-scrollbar">
                {messages.length === 0 && (
                     <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                        <MicrophoneIcon className="w-16 h-16 mb-4 text-gray-300" />
                        <p className="text-lg font-medium">Ready to talk?</p>
                        <p className="text-sm text-gray-400">Tap the microphone to begin your conversation.</p>
                    </div>
                )}
                <div className="flex flex-col space-y-2">
                    {messages.map((msg) => (
                        <ChatMessage key={msg.id} message={msg} showListenButton={false} onRate={handleRateMessage} />
                    ))}
                    <div ref={chatEndRef} />
                </div>
            </div>

            <div className="p-4 md:p-6 border-t border-gray-200 flex flex-col items-center justify-center">
                <p className="text-sm text-gray-600 mb-4 h-5">{getStatusText()}</p>
                <button
                    onClick={isRecording ? stopSession : startSession}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ease-in-out shadow-lg
                        ${isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}
                    `}
                >
                    <MicrophoneIcon className="w-10 h-10 text-white" />
                </button>
            </div>
        </div>
    );
};

export default VoiceAssistant;