// lib/types.ts

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  
  // Multiple data types
  weatherData?: WeatherData;
  flightOptions?: FlightOption[];
  hotelOptions?: HotelOption[];
  
  // Trip planning state
  isDecisionStep?: boolean;
  decisionType?: 'hotels' | 'flights' | 'summary';
  selectedFlightId?: string;
  selectedHotelId?: string;
  
  // Tool confirmation
  isToolConfirmation?: boolean;
  toolCallRequest?: ToolCallRequest;
}

export interface ToolCallRequest {
  id: string;
  name: string;
  args?: {
    location?: string;
    [key: string]: any;
  };
}

export interface FlightOption {
  id: string;
  airline: string;
  flightNumber: string;
  departure: {
    airport: string;
    time: string;
    terminal?: string;
  };
  arrival: {
    airport: string;
    time: string;
    terminal?: string;
  };
  duration: string;
  price: number;
  currency: string;
  seatsAvailable: boolean;
}

export interface HotelOption {
  id: string;
  name: string;
  location: string;
  rating: number;
  reviewScore: number;
  reviewCount: number;
  pricePerNight: number;
  currency: string;
  imageUrl?: string;
  amenities?: string[];
}

export interface TripSummary {
  destination: string;
  travelDates?: {
    start: string;
    end: string;
  };
  weather: WeatherData;
  selectedFlight?: FlightOption;
  selectedHotel?: HotelOption;
  totalCost: number;
  itinerary: string[];
}

export interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
    localtime: string;
  };
  current: {
    temp_c: number;
    temp_f: number;
    condition: {
      text: string;
      icon: string;
    };
    wind_kph: number;
    humidity: number;
    feelslike_c: number;
    uv: number;
  };
}

/**
 * Centralized chat state (optional usage)
 * Matches the new ChatInterface logic
 */
export interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  isWaitingForToolConfirm: boolean;
}


