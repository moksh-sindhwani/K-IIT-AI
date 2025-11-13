

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message } from '../types';
import { getChatResponse } from '../services/geminiService';
import ChatMessage from './ChatMessage';
import SendIcon from './icons/SendIcon';
import { Language, UI_TEXT } from '../constants';
import Menu from './Menu';

interface ChatbotProps {
    language: Language;
    setLanguage: (language: Language) => void;
}

const Chatbot: React.FC<ChatbotProps> = ({ language, setLanguage }) => {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'initial', sender: 'bot', text: UI_TEXT[language].initialMessage, isFinal: true }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isTextLoading, setIsTextLoading] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    setMessages([{ id: 'initial', sender: 'bot', text: UI_TEXT[language].initialMessage, isFinal: true }]);
    setIsMenuOpen(true);
  }, [language]);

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

  const handleSendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim() || isTextLoading) return;
    setIsMenuOpen(false);

    const userMessage: Message = { id: Date.now().toString(), sender: 'user', text: messageText.trim() };
    setMessages(prev => [...prev, userMessage]);
    setIsTextLoading(true);
    setUserInput('');
    
    const typingMessage: Message = { id: 'typing', sender: 'bot', text: '', isTyping: true };
    setMessages(prev => [...prev, typingMessage]);
    scrollToBottom();

    const chatHistory = [...messages, userMessage].filter(m => !m.isTyping && m.id !== 'initial');

    try {
        const botResponseText = await getChatResponse(messageText.trim(), chatHistory, language);

        const linkRegex = /\[LINK:(.*?)\|(.*?)\]/g;
        const links: { text: string; url: string }[] = [];
        let cleanText = botResponseText;

        const matches = [...botResponseText.matchAll(linkRegex)];
        if (matches.length > 0) {
            matches.forEach(match => {
                links.push({ text: match[1], url: match[2] });
            });
            cleanText = botResponseText.replace(linkRegex, '').trim();
        }

        let finalBotMessage: Message;
        
        if (botResponseText.includes('[SHOW_MAP]')) {
            finalBotMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'bot',
                text: UI_TEXT[language].mapIntro,
                mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3499.992220942468!2d77.11283147514926!3d28.69050608021184!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d03ee4a172b0d%3A0x877ddac463677881!2sKIIT%20World%20School!5e0!3m2!1sen!2sus!4v1700000000000',
                isFinal: true
            };
        } else if (botResponseText.includes('[VIRTUAL_TOUR]')) {
            finalBotMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'bot',
                text: UI_TEXT[language].virtualTourIntro,
                videoUrl: 'https://www.youtube.com/watch?v=W9kbDGXrSgI',
                isFinal: true
            };
        } else if (botResponseText.includes('[BOOK_VISIT]')) {
            finalBotMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'bot',
                text: UI_TEXT[language].bookVisitIntro,
                links: [{ text: 'Book a School Tour', url: 'https://www.kiitworld.in/inquiry-form/' }],
                isFinal: true
            };
        } else if (botResponseText.includes('[BROCHURE]')) {
            finalBotMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'bot',
                text: UI_TEXT[language].brochureIntro,
                links: [{ text: 'Download Brochure', url: 'https://www.kiitworld.in/wp-content/uploads/2020/07/KIITWorldDel_EFlipBook_Dec22.pdf' }], 
                isFinal: true
            };
        } else {
             finalBotMessage = { 
                id: (Date.now() + 1).toString(), 
                sender: 'bot', 
                text: cleanText, 
                links: links.length > 0 ? links : undefined,
                isFinal: true 
            };
        }
        
        setMessages(prev => {
            const newMessages = prev.filter(m => !m.isTyping);
            return [...newMessages, finalBotMessage];
        });

    } catch (error) {
        const errorMessage: Message = { id: (Date.now() + 1).toString(), sender: 'bot', text: "Sorry, I encountered an error. Please try again.", isFinal: true };
        setMessages(prev => {
            const newMessages = prev.filter(m => !m.isTyping);
            return [...newMessages, errorMessage];
        });
    } finally {
        setIsTextLoading(false);
    }
  }, [isTextLoading, messages, language]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(userInput);
  };

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-b-lg">
      <div className="flex-grow p-6 overflow-y-auto custom-scrollbar">
        <div className="flex flex-col space-y-2">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} showListenButton={true} onRate={handleRateMessage} />
          ))}
          <div ref={chatEndRef} />
        </div>
      </div>
      
      <div className="p-4 md:p-6 border-t border-gray-200">
        <Menu 
            onMenuItemClick={handleSendMessage} 
            language={language}
            isOpen={isMenuOpen}
            onToggle={() => setIsMenuOpen(!isMenuOpen)}
        />

        <div className="flex items-center justify-center gap-2 mb-4">
            <button onClick={() => setLanguage('English')} className={`px-4 py-1.5 text-sm font-medium rounded-full ${language === 'English' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>English</button>
            <button onClick={() => setLanguage('Hindi')} className={`px-4 py-1.5 text-sm font-medium rounded-full ${language === 'Hindi' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>हिन्दी</button>
        </div>

        <div className="relative">
             <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder={UI_TEXT[language].placeholder}
                    className="w-full pl-4 pr-12 py-3 bg-white rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-black placeholder-gray-500"
                    disabled={isTextLoading}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                    <button type="submit" disabled={isTextLoading || !userInput.trim()} className="p-2 bg-white rounded-full text-gray-500 disabled:text-gray-300 hover:text-blue-600 transition-colors">
                        <SendIcon className="w-6 h-6" />
                    </button>
                </div>
            </form>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;