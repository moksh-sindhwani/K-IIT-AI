import React from 'react';

const ActivitiesIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a10 10 0 1 0 10 10" />
        <path d="M12 2a10 10 0 1 1-10 10" />
        <path d="M2 12h20" />
        <path d="M12 2a10 10 0 1 0-10 10" />
    </svg>
);

export default ActivitiesIcon;
