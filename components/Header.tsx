import React from 'react';
import ChatIcon from './icons/ChatIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';

type Mode = 'chatbot' | 'voice';

interface HeaderProps {
    mode: Mode;
    setMode: (mode: Mode) => void;
}

const Header: React.FC<HeaderProps> = ({ mode, setMode }) => {
    return (
        <div className="relative flex flex-col items-center p-4 md:p-6 border-b border-gray-200 bg-white">
            <div className="flex items-center gap-3 mb-4">
                <ChatIcon className="w-10 h-10 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-800">K-IIT AI Assistant</h1>
            </div>
            <div className="relative flex items-center bg-gray-100 p-1 rounded-full">
                <button
                    onClick={() => setMode('chatbot')}
                    className={`relative z-10 flex items-center justify-center w-32 px-4 py-2 text-sm font-semibold transition-colors rounded-full ${mode === 'chatbot' ? 'text-white' : 'text-gray-600'}`}
                >
                    <ChatIcon className="w-5 h-5 mr-2" />
                    Chatbot
                </button>
                <button
                    onClick={() => setMode('voice')}
                     className={`relative z-10 flex items-center justify-center w-32 px-4 py-2 text-sm font-semibold transition-colors rounded-full ${mode === 'voice' ? 'text-white' : 'text-gray-600'}`}
                >
                    <MicrophoneIcon className="w-5 h-5 mr-2" />
                    Voice Assistant
                </button>
                <span
                    className="absolute top-1 left-1 w-32 h-[calc(100%-0.5rem)] bg-blue-600 rounded-full shadow-md transition-transform duration-300 ease-in-out"
                    style={{ transform: mode === 'voice' ? 'translateX(128px)' : 'translateX(0)' }}
                ></span>
            </div>
        </div>
    );
};

export default Header;