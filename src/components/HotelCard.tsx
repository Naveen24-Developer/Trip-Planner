// src/components/HotelCard.tsx
'use client';

import React, { useState } from 'react';
import { HotelOption } from '@/lib/types';
import { MapPin, Star, Users, Check, Wifi, Coffee, Dumbbell } from 'lucide-react';

interface HotelCardProps {
  hotel: HotelOption;
  isSelected: boolean;
  onSelect: (hotelId: string) => void;
  nights?: number;
}

const HotelCard: React.FC<HotelCardProps> = ({ hotel, isSelected, onSelect, nights = 3 }) => {
  const [isHovered, setIsHovered] = useState(false);
  const totalPrice = hotel.pricePerNight * nights;

  // Amenity icons mapping
  const getAmenityIcon = (amenity: string) => {
    if (amenity.toLowerCase().includes('wifi')) return <Wifi size={12} />;
    if (amenity.toLowerCase().includes('breakfast')) return <Coffee size={12} />;
    if (amenity.toLowerCase().includes('fitness')) return <Dumbbell size={12} />;
    return null;
  };

  return (
    <div 
      className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${
        isSelected 
          ? 'border-emerald-500 bg-gradient-to-r from-emerald-50 to-teal-50 shadow-sm' 
          : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-sm'
      } ${isHovered && !isSelected ? 'scale-[1.01]' : ''}`}
      onClick={() => onSelect(hotel.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900">{hotel.name}</h3>
            <div className="flex items-center bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">
              <Star className="w-3 h-3 text-amber-500 mr-1" />
              <span className="text-xs font-medium text-amber-700">{hotel.rating}</span>
            </div>
          </div>
          
          <div className="flex items-center text-sm text-gray-600 mb-2">
            <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="truncate">{hotel.location}</span>
          </div>

          {/* Amenities */}
          {hotel.amenities && hotel.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {hotel.amenities.slice(0, 4).map((amenity, idx) => (
                <div key={idx} className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-full">
                  {getAmenityIcon(amenity)}
                  <span className="text-xs text-gray-700">{amenity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {isSelected && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-1.5 rounded-full ml-2 animate-pulse">
            <Check size={14} />
          </div>
        )}
      </div>

      {/* Rating and Reviews */}
      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-1">
          <div className="text-lg font-bold text-gray-900">{hotel.reviewScore}</div>
          <div className="text-xs text-gray-500">/10</div>
        </div>
        <div className="text-sm text-gray-600">
          <Users className="inline w-3 h-3 mr-1" />
          {hotel.reviewCount.toLocaleString()} reviews
        </div>
      </div>

      {/* Price and Select Button */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div>
          <div className="text-lg font-bold text-gray-900">
            ₹{hotel.pricePerNight} <span className="text-sm font-normal text-gray-600">/night</span>
          </div>
          <div className="text-xs text-gray-500">
            Total for {nights} nights: <span className="font-semibold">₹{totalPrice}</span>
          </div>
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(hotel.id);
          }}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            isSelected
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {isSelected ? '✓ Selected' : 'Select Hotel'}
        </button>
      </div>
    </div>
  );
};

export default HotelCard;