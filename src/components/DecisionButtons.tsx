// src/components/DecisionButtons.tsx
'use client';

import React from 'react';
import { X, Check } from 'lucide-react';

interface DecisionButtonsProps {
  onYes: () => void;
  onNo: () => void;
  question: string;
  type?: 'hotels' | 'flights' | 'general';
}

const DecisionButtons: React.FC<DecisionButtonsProps> = ({ onYes, onNo, question }) => {
  return (
    <div className="mt-4 animate-fade-in-up">
      <div className="text-sm font-medium text-gray-700 mb-3">{question}</div>
      <div className="flex flex-col sm:flex-row gap-2">
        <button 
          onClick={onYes}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 
                   hover:from-blue-600 hover:to-blue-700 text-white font-medium rounded-lg 
                   transition-all shadow-sm hover:shadow-md flex-1 group"
        >
          <Check className="w-4 h-4 group-hover:scale-110 transition-transform" />
          Yes, Search Hotels
        </button>
        <button 
          onClick={onNo}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 
                   text-gray-700 font-medium rounded-lg transition-all shadow-sm flex-1 group"
        >
          <X className="w-4 h-4 group-hover:scale-110 transition-transform" />
          Skip Hotels
        </button>
      </div>
    </div>
  );
};

export default DecisionButtons;