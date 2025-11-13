import React, { useState } from 'react';
import Chatbot from './Chatbot';
import VoiceAssistant from './VoiceAssistant';
import Header from './Header';
import { Language } from '../constants';

type Mode = 'chatbot' | 'voice';

const MainView: React.FC = () => {
    const [mode, setMode] = useState<Mode>('chatbot');
    const [language, setLanguage] = useState<Language>('English');

    return (
        <div className="w-full h-full flex flex-col bg-white">
            <Header mode={mode} setMode={setMode} />
            <div className="flex-grow overflow-hidden">
                {mode === 'chatbot' ? <Chatbot language={language} setLanguage={setLanguage} /> : <VoiceAssistant language={language} />}
            </div>
        </div>
    );
};

export default MainView;