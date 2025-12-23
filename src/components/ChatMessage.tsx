import React from "react";
import { Message } from "@/lib/types";
import { User, Sparkles } from "lucide-react";
import WeatherCard from "../components/WeatherCard";
import FlightCard from "../components/FlightCard";
import HotelCard from "../components/HotelCard";
import DecisionButtons from "../components/DecisionButtons";

interface ChatMessageProps {
  message: Message;
  onSelectFlight?: (messageId: string, flightId: string) => void;
  onSelectHotel?: (messageId: string, hotelId: string) => void;
  onHotelDecision?: (messageId: string, includeHotels: boolean) => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onSelectFlight,
  onSelectHotel,
  onHotelDecision,
}) => {
  const isUser = message.role === "user";
  const isStreaming = message.isStreaming;
  const isDecisionStep = message.isDecisionStep;
  const decisionType = message.decisionType;

  // Determine if this is a hotel search decision
  const isHotelSearchDecision = decisionType === "hotels";

  return (
    <div
      className={`flex w-full ${isUser ? "justify-end" : "justify-start"} mb-6`}
    >
      <div
        className={`flex ${
          isUser ? "flex-row-reverse" : "flex-row"
        } items-start gap-3 max-w-[85%] md:max-w-[80%]`}
      >
        {/* Avatar */}
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isUser
              ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white"
              : "bg-gradient-to-br from-purple-500 to-pink-500 text-white"
          }`}
        >
          {isUser ? <User size={16} /> : <Sparkles size={16} />}
        </div>

        {/* Message Content */}
        <div className={`flex-1 ${isUser ? "items-end" : "items-start"}`}>
          {/* Message Bubble */}
          <div
            className={`rounded-2xl px-4 py-3 ${
              isUser
                ? "bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-500 rounded-r-lg text-gray-800"
                : "bg-white border border-gray-200 rounded-lg shadow-sm text-gray-900"
            }`}
          >
            {/* Streaming cursor */}
            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-blue-500 animate-pulse"></span>
            )}

            {/* Message Text */}
            <div className="prose prose-sm max-w-none">
              <div className="whitespace-pre-wrap leading-relaxed">
                {message.content.split("\n").map((line, i) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < message.content.split("\n").length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Weather Card */}
            {message.weatherData && (
              <div className="mt-3 animate-fade-in-up">
                <WeatherCard data={message.weatherData} />
              </div>
            )}

            {/* Flight Options */}
            {message.flightOptions && onSelectFlight && (
              <div className="mt-4 space-y-3">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Available Flights:
                </h4>
                {message.flightOptions.map((flight) => (
                  <FlightCard
                    key={flight.id}
                    flight={flight}
                    isSelected={message.selectedFlightId === flight.id}
                    onSelect={(flightId) =>
                      onSelectFlight(message.id, flightId)
                    }
                  />
                ))}
              </div>
            )}

            {/* Hotel Options - only show if we have hotels to select from */}
            {message.hotelOptions && onSelectHotel && (
              <div className="mt-4 space-y-3">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Available Hotels:
                </h4>
                {message.hotelOptions.map((hotel) => (
                  <HotelCard
                    key={hotel.id}
                    hotel={hotel}
                    isSelected={message.selectedHotelId === hotel.id}
                    onSelect={(hotelId) => onSelectHotel(message.id, hotelId)}
                    nights={3}
                  />
                ))}
              </div>
            )}

            {/* Hotel Search Decision - only show when NO hotels are displayed */}
            {isDecisionStep && isHotelSearchDecision && onHotelDecision && !message.hotelOptions && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <DecisionButtons
                  question="Search for hotels in your destination?"
                  type="hotels"
                  onYes={() => onHotelDecision(message.id, true)}
                  onNo={() => onHotelDecision(message.id, false)}
                />
              </div>
            )}
          </div>

          {/* Timestamp */}
          <div
            className={`text-xs text-gray-500 mt-1 px-1 ${
              isUser ? "text-right" : "text-left"
            }`}
          >
            {message.timestamp.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h12",
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
