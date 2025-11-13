import React from 'react';

const BotIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M4 10v11h16V10l-8-5-8 5zm0 10H3V10l9-6 9 6v10h-1zm2-8h2v2H6v-2zm4 0h2v2h-2v-2zm4 0h2v2h-2v-2z"></path>
    </svg>
);

export default BotIcon;