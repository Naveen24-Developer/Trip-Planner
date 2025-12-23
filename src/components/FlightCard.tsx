// src/components/FlightCard.tsx
'use client';

import React, { useState } from 'react';
import { FlightOption } from '@/lib/types';
import { Plane, Clock, Check } from 'lucide-react';

interface FlightCardProps {
  flight: FlightOption;
  isSelected: boolean;
  onSelect: (flightId: string) => void;
}

const FlightCard: React.FC<FlightCardProps> = ({ flight, isSelected, onSelect }) => {
  const [isHovered, setIsHovered] = useState(false);

  const formatTime = (timeString: string) => {
    if (!timeString) return '--:--';
    try {
      const date = new Date(timeString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  return (
    <div 
      className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${
        isSelected 
          ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-sm' 
          : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm'
      } ${isHovered && !isSelected ? 'scale-[1.01]' : ''}`}
      onClick={() => onSelect(flight.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-blue-100' : 'bg-gray-100'}`}>
              <Plane className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{flight.airline}</h3>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="font-medium bg-gray-100 px-2 py-0.5 rounded">{flight.flightNumber}</span>
                <span>•</span>
                <span className="flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  {flight.duration}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        {isSelected && (
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-1.5 rounded-full animate-pulse">
            <Check size={14} />
          </div>
        )}
      </div>

      {/* Flight Route */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex flex-col items-center flex-1">
          <div className="text-lg font-bold text-gray-900">{formatTime(flight.departure.time)}</div>
          <div className="text-xs text-gray-600 mt-1">{flight.departure.airport}</div>
          {flight.departure.terminal && (
            <div className="text-xs text-gray-500">Terminal {flight.departure.terminal}</div>
          )}
        </div>
        
        <div className="flex flex-col items-center mx-4">
          <div className="w-full h-0.5 bg-gray-300 mb-2"></div>
          <div className="flex items-center text-xs text-gray-500">
            <Plane className="w-3 h-3 mr-1 rotate-45" />
            Direct
          </div>
        </div>
        
        <div className="flex flex-col items-center flex-1">
          <div className="text-lg font-bold text-gray-900">{formatTime(flight.arrival.time)}</div>
          <div className="text-xs text-gray-600 mt-1">{flight.arrival.airport}</div>
          {flight.arrival.terminal && (
            <div className="text-xs text-gray-500">Terminal {flight.arrival.terminal}</div>
          )}
        </div>
      </div>

      {/* Price and Select Button */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div>
          <div className="text-lg font-bold text-gray-900">
            ₹{flight.price} <span className="text-sm font-normal text-gray-600">{flight.currency}</span>
          </div>
          <div className="text-xs text-gray-500">Per person • Economy</div>
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(flight.id);
          }}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            isSelected
              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {isSelected ? '✓ Selected' : 'Select Flight'}
        </button>
      </div>
    </div>
  );
};

export default FlightCard;