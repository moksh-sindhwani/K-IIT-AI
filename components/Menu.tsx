import React from 'react';
import { Language, MENU_ITEMS } from '../constants';
import AdmissionIcon from './icons/AdmissionIcon';
import FeeIcon from './icons/FeeIcon';
import SafetyIcon from './icons/SafetyIcon';
import ActivitiesIcon from './icons/ActivitiesIcon';
import TourIcon from './icons/TourIcon';
import VisitIcon from './icons/VisitIcon';
import ChevronUpIcon from './icons/ChevronUpIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';

interface MenuProps {
    onMenuItemClick: (text: string) => void;
    language: Language;
    isOpen: boolean;
    onToggle: () => void;
}

const iconMap: { [key: string]: React.ReactNode } = {
    admission: <AdmissionIcon className="w-6 h-6 text-blue-600" />,
    fees: <FeeIcon className="w-6 h-6 text-blue-600" />,
    safety: <SafetyIcon className="w-6 h-6 text-blue-600" />,
    activities: <ActivitiesIcon className="w-6 h-6 text-blue-600" />,
    tour: <TourIcon className="w-6 h-6 text-blue-600" />,
    visit: <VisitIcon className="w-6 h-6 text-blue-600" />,
};

const Menu: React.FC<MenuProps> = ({ onMenuItemClick, language, isOpen, onToggle }) => {

    return (
        <div className="mb-4">
            <button
                onClick={onToggle}
                className="w-full flex justify-between items-center py-2 text-left font-semibold text-gray-700"
                aria-expanded={isOpen}
            >
                <span>Menu</span>
                {isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </button>
            {isOpen && (
                <div className="mt-2 space-y-2 border-t pt-2">
                    {MENU_ITEMS[language].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => onMenuItemClick(item.text)}
                            className="w-full flex items-center gap-4 p-3 rounded-lg text-left text-gray-800 hover:bg-gray-100 transition-colors"
                        >
                            {iconMap[item.id]}
                            <span className="font-medium text-blue-800">{item.text}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Menu;