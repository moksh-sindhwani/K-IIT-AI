


import React, { useState } from 'react';
import { Message } from '../types';
import BotIcon from './icons/BotIcon';
import UserIcon from './icons/UserIcon';
import SpeakerIcon from './icons/SpeakerIcon';
import PlayIcon from './icons/PlayIcon';
import LinkIcon from './icons/LinkIcon';
import StarRating from './StarRating';
import { getTextToSpeech, decode, decodeAudioData } from '../services/geminiService';

interface ChatMessageProps {
  message: Message;
  showListenButton?: boolean;
  onRate?: (messageId: string, rating: number) => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, showListenButton = true, onRate }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isBot = message.sender === 'bot';

  const handlePlayAudio = async () => {
    if (isSpeaking || !message.text || message.isTyping) return;
    setIsSpeaking(true);
    try {
      const audioData = await getTextToSpeech(message.text);
      if (audioData) {
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBuffer = await decodeAudioData(decode(audioData), outputAudioContext, 24000, 1);
        const source = outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputAudioContext.destination);
        source.start();
        source.onended = () => {
          setIsSpeaking(false);
        };
      } else {
        setIsSpeaking(false);
      }
    } catch (error) {
      console.error("Error generating or playing audio:", error);
      setIsSpeaking(false);
    }
  };

  const renderBotMessage = (text: string) => {
    const lines = text.split('\n');

    // Regex for splitting by linkable parts (phone numbers, emails)
    const linkableRegex = /(\+91\s\d{10}|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

    // Regexes for testing what kind of link a part is
    const phoneRegex = /^\+91\s\d{10}$/;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    return lines.map((line, index) => {
      if (line.trim().startsWith('* ')) {
        line = '• ' + line.trim().substring(2);
      }
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <p key={index} className="my-1">
          {parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={i}>{part.slice(2, -2)}</strong>;
            }

            const subParts = part.split(linkableRegex).filter(Boolean);
            
            return subParts.map((subPart, j) => {
                if (emailRegex.test(subPart)) {
                    return <a key={`${i}-${j}`} href={`mailto:${subPart}`} className="text-blue-600 underline hover:text-blue-800">{subPart}</a>;
                }
                if (phoneRegex.test(subPart)) {
                    return <a key={`${i}-${j}`} href={`tel:${subPart.replace(/\s/g, '')}`} className="text-blue-600 underline hover:text-blue-800">{subPart}</a>;
                }
                return <span key={`${i}-${j}`}>{subPart}</span>;
            });
          })}
        </p>
      );
    });
  };
  
  const showListen = showListenButton && message.text;
  const showRating = isBot && message.isFinal && onRate;

  return (
    <div className={`flex items-start gap-3 my-2 ${isBot ? '' : 'justify-end'}`}>
      {isBot && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
          <BotIcon className="w-6 h-6 text-white" />
        </div>
      )}
      <div className={`relative px-4 py-3 rounded-lg max-w-lg break-words shadow-sm transition-opacity duration-300 ${isBot ? 'bg-gray-100 border border-gray-200 text-black' : 'bg-blue-600 text-white'} ${message.isFinal === false ? 'opacity-70' : 'opacity-100'}`}>
        {message.isTyping ? (
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-300ms]"></span>
            <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-150ms]"></span>
            <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce"></span>
          </div>
        ) : (
          isBot ? (
            <div>
              {renderBotMessage(message.text)}
              {message.mapUrl && (
                  <div className="mt-3 rounded-lg overflow-hidden border border-gray-200">
                      <iframe
                          src={message.mapUrl}
                          width="100%"
                          height="250"
                          style={{ border: 0 }}
                          allowFullScreen={true}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                      ></iframe>
                  </div>
              )}
              {message.videoUrl && (
                <div className="mt-3">
                  <a
                    href={message.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <PlayIcon className="w-5 h-5 text-red-600" />
                    <span>Watch Virtual Tour</span>
                  </a>
                </div>
              )}
              {message.links && message.links.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                    {message.links.map((link, index) => (
                        <a
                            key={index}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 font-semibold rounded-lg hover:bg-blue-200 transition-colors text-sm shadow-sm border border-blue-200"
                        >
                            <LinkIcon className="w-4 h-4" />
                            <span>{link.text}</span>
                        </a>
                    ))}
                </div>
              )}
               {(showListen || showRating) && (
                <div className="mt-2 pt-2 border-t border-gray-200 flex items-center flex-wrap gap-4">
                    {showListen && (
                        <button 
                            onClick={handlePlayAudio} 
                            disabled={isSpeaking} 
                            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 disabled:opacity-50 disabled:cursor-wait"
                        >
                            <SpeakerIcon className={`w-4 h-4 ${isSpeaking ? 'animate-pulse text-blue-600' : ''}`} />
                            {isSpeaking ? 'Speaking...' : 'Listen'}
                        </button>
                    )}
                    {showRating && (
                        <div className="ml-auto">
                            <StarRating
                                messageId={message.id}
                                rating={message.rating}
                                onRate={(rating) => onRate(message.id, rating)}
                            />
                        </div>
                    )}
                </div>
              )}
            </div>
          ) : <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
       {!isBot && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600">
          <UserIcon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
};

export default ChatMessage;