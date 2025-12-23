// src/components/ChatInterface.tsx
"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  MapPin,
  RefreshCw,
  Plane,
  Hotel,
  CloudSun,
} from "lucide-react";
import type {
  Message,
  WeatherData,
  FlightOption,
  HotelOption,
} from "@/lib/types";
import { sendUserMessage } from "@/lib/geminiService";
import { getWeather } from "@/lib/weatherService";
import { searchFlights, FlightSearchParams } from "@/lib/flightService";
import { searchHotels, HotelSearchParams } from "@/lib/hotelService";
import ChatMessage from "../components/ChatMessage";

const generateId = () => crypto.randomUUID();

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: generateId(),
      role: "model",
      content:
        '👋 **Welcome to TripGenius AI** ✈️🏨🌤️\n\nI\'ll guide you through planning your perfect trip step by step.\n\n**Just tell me:**\n• Where you want to go\n• When you want to travel\n• How many people\n\nOr try: "Plan trip to Paris"',
      timestamp: new Date(),
    },
  ]);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentDestination, setCurrentDestination] = useState("");
  const [tripDetails, setTripDetails] = useState<{
    destination: string;
    departureCity?: string;
    checkin?: string;
    checkout?: string;
    guests?: number;
  }>({
    destination: "",
    guests: 2,
  });

  const [currentStep, setCurrentStep] = useState<
    "weather" | "flights" | "hotel_decision" | "hotels" | "summary"
  >("weather");
  const [selectedFlight, setSelectedFlight] = useState<FlightOption | null>(
    null
  );
  const [selectedHotel, setSelectedHotel] = useState<HotelOption | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  // Focus input on load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleStreamUpdate = (
    chunkText: string,
    done: boolean,
    messageId: string
  ) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              content: msg.content + chunkText,
              isStreaming: !done,
            }
          : msg
      )
    );

    if (done) setIsStreaming(false);
  };

  const addMessage = (
    content: string,
    role: "user" | "model" = "model",
    data?: any
  ) => {
    const newMessage: Message = {
      id: generateId(),
      role,
      content,
      timestamp: new Date(),
      ...data,
    };
    setMessages((prev) => [...prev, newMessage]);
    return newMessage;
  };

  const startWeatherCheck = async (destination: string) => {
    setIsStreaming(true);
    setCurrentDestination(destination);
    setTripDetails((prev) => ({ ...prev, destination }));
    setCurrentStep("weather");

    // Add weather checking message
    const checkingMessage = addMessage(
      `🌤️ **Checking weather in ${destination}...**`
    );

    try {
      const weather = await getWeather(destination);
      if (weather) {
        setWeatherData(weather);

        // Update message with weather data
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === checkingMessage.id
              ? {
                  ...msg,
                  content: `✅ **Current Weather in ${destination}:**\n\n${weather.current.condition.text} at ${weather.current.temp_c}°C\nHumidity: ${weather.current.humidity}%\nWind: ${weather.current.wind_kph} km/h`,
                  weatherData: weather,
                }
              : msg
          )
        );

        // Ask for departure city for flights
        setTimeout(() => {
          askForDepartureCity(destination);
        }, 1000);
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === checkingMessage.id
              ? {
                  ...msg,
                  content: `❌ Could not fetch weather for ${destination}. Let's continue with trip planning...`,
                }
              : msg
          )
        );

        // Still ask for departure city even if weather fails
        setTimeout(() => {
          askForDepartureCity(destination);
        }, 1000);
      }
    } catch (error) {
      console.error("Weather check failed:", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === checkingMessage.id
            ? {
                ...msg,
                content: `⚠️ Weather service temporarily unavailable. Continuing with trip planning...`,
              }
            : msg
        )
      );

      setTimeout(() => {
        askForDepartureCity(destination);
      }, 1000);
    } finally {
      setIsStreaming(false);
    }
  };

  const askForDepartureCity = (destination: string) => {
    addMessage(
      `✈️ **Great! Now let's find flights to ${destination}.**\n\n**Where will you be departing from?**\n\n_Example: "New York", "LAX", "London Heathrow"_`
    );
    setCurrentStep("flights");
  };

  const searchForFlights = async (departureCity: string) => {
    setIsStreaming(true);
    setTripDetails((prev) => ({ ...prev, departureCity }));

    // Default dates: tomorrow to 4 days later
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const returnDate = new Date(tomorrow);
    returnDate.setDate(returnDate.getDate() + 4);

    const flightSearchMessage = addMessage(
      `🔍 **Searching flights from ${departureCity} to ${currentDestination}...**`
    );

    try {
      const flightParams: FlightSearchParams = {
        departure: departureCity,
        arrival: currentDestination,
        date: tomorrow.toISOString().split("T")[0],
      };

      const flights = await searchFlights(flightParams);

      if (flights.length > 0) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === flightSearchMessage.id
              ? {
                  ...msg,
                  content: `✅ **Found ${flights.length} available flights:**\n\nPlease select your preferred flight:`,
                  flightOptions: flights,
                  isDecisionStep: true,
                  decisionType: "flights",
                }
              : msg
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === flightSearchMessage.id
              ? {
                  ...msg,
                  content: `❌ No flights found for those dates. Try different dates or cities.`,
                  isDecisionStep: true,
                  decisionType: "flights",
                }
              : msg
          )
        );
      }
    } catch (error) {
      console.error("Flight search failed:", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === flightSearchMessage.id
            ? {
                ...msg,
                content: `⚠️ Flight search service temporarily unavailable. Please try again later.`,
                isDecisionStep: true,
                decisionType: "flights",
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleFlightSelection = (flightId: string, messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message?.flightOptions) return;

    const selectedFlight = message.flightOptions.find((f) => f.id === flightId);
    if (!selectedFlight) return;

    setSelectedFlight(selectedFlight);

    // Update message to show selection
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              content: `✅ **Flight Selected:** ${selectedFlight.airline} (${
                selectedFlight.flightNumber
              })\n${selectedFlight.departure.airport} → ${
                selectedFlight.arrival.airport
              }\nDeparture: ${
                selectedFlight.departure.time.split("T")[1]?.slice(0, 5) ||
                "--:--"
              }\nPrice: ₹${selectedFlight.price}`,
              selectedFlightId: flightId,
              flightOptions: undefined,
              isDecisionStep: false,
            }
          : msg
      )
    );

    // Ask about hotels
    setTimeout(() => {
      askAboutHotels();
    }, 500);
  };

  const askAboutHotels = () => {
    setCurrentStep("hotel_decision");
    addMessage(
      `🏨 **Great choice! Now about accommodation in ${currentDestination}...**\n\n**Would you like me to search for hotels?**`,
      "model",
      {
        isDecisionStep: true,
        decisionType: "hotels",
      }
    );
  };

  const handleHotelDecision = (includeHotels: boolean, messageId: string) => {
    // Update decision message
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              content: includeHotels
                ? `🔍 **Searching for hotels in ${currentDestination}...**`
                : `⏭️ **Skipping hotel search.**\n\nGenerating your trip summary...`,
              isDecisionStep: false,
            }
          : msg
      )
    );

    if (includeHotels) {
      setCurrentStep("hotels");
      // Start hotel search
      setTimeout(() => {
        searchForHotels();
      }, 500);
    } else {
      // Skip to summary
      setCurrentStep("summary");
      setTimeout(() => {
        generateTripSummary();
      }, 1000);
    }
  };

  // Also update searchForHotels to handle API errors better:
  const searchForHotels = async () => {
    setIsStreaming(true);

    // Default dates: tomorrow to 4 days later (same as flight dates)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const checkoutDate = new Date(tomorrow);
    checkoutDate.setDate(checkoutDate.getDate() + 3); // 3 nights stay

    const hotelSearchMessage = addMessage(
      `🔍 **Searching hotels in ${currentDestination}...**`
    );

    try {
      const hotelParams: HotelSearchParams = {
        location: currentDestination,
        checkin: tomorrow.toISOString().split("T")[0],
        checkout: checkoutDate.toISOString().split("T")[0],
        guests: tripDetails.guests || 2,
      };

      console.log("🏨 Searching hotels with params:", hotelParams);

      const hotels = await searchHotels(hotelParams);

      if (hotels && hotels.length > 0) {
        console.log("✅ Hotels found:", hotels.length);

        // Update the searching message with results
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === hotelSearchMessage.id
              ? {
                  ...msg,
                  content: `✅ **Found ${hotels.length} available hotels in ${currentDestination}:**\n\nSelect your preferred hotel:`,
                  hotelOptions: hotels,
                  isDecisionStep: false,
                  decisionType: undefined,
                }
              : msg
          )
        );
      } else {
        console.log("❌ No hotels found");
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === hotelSearchMessage.id
              ? {
                  ...msg,
                  content: `❌ No hotels found for those dates. Generating summary without hotel information...`,
                }
              : msg
          )
        );

        setTimeout(() => {
          generateTripSummary();
        }, 1500);
      }
    } catch (error) {
      console.error("❌ Hotel search failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === hotelSearchMessage.id
            ? {
                ...msg,
                content: `⚠️ **Hotel Search Error:** ${errorMessage}\n\nGenerating summary without hotel information...`,
              }
            : msg
        )
      );

      setTimeout(() => {
        generateTripSummary();
      }, 1500);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleHotelSelection = (hotelId: string, messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message?.hotelOptions) return;

    const selectedHotel = message.hotelOptions.find((h) => h.id === hotelId);
    if (!selectedHotel) return;

    // Update state immediately
    setSelectedHotel(selectedHotel);

    // Update message to show selection
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              content: `✅ **Hotel Selected:** ${selectedHotel.name}\nLocation: ${selectedHotel.location}\nRating: ${selectedHotel.rating}/5\nPrice: ₹${selectedHotel.pricePerNight}/night`,
              selectedHotelId: hotelId,
              hotelOptions: undefined,
              isDecisionStep: false,
            }
          : msg
      )
    );

    // Set current step and generate summary with the selected hotel immediately
    setCurrentStep("summary");
    setTimeout(() => {
      generateTripSummaryWithHotel(selectedHotel);
    }, 800);
  };

  const generateTripSummaryWithHotel = (hotel?: HotelOption) => {
    setIsStreaming(true);

    const summaryMessage = addMessage(
      `📋 **Generating your complete trip summary...**`
    );

    // Calculate dates
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const endDate = new Date(tomorrow);
    endDate.setDate(endDate.getDate() + 3);

    const nights = 3;
    const flightCost = selectedFlight?.price || 0;
    const hotelToUse = hotel || selectedHotel;
    const hotelCost = (hotelToUse?.pricePerNight || 0) * nights;
    const totalCost = flightCost + hotelCost;

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === summaryMessage.id
            ? {
                ...msg,
                content: `# 🧳 **Trip Summary: ${currentDestination}**

## 📅 Travel Details
**Destination:** ${currentDestination}
**Travel Dates:** ${tomorrow.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })} - ${endDate.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
**Duration:** ${nights} nights
**Travelers:** ${tripDetails.guests || 2} adults

---

## 🌤️ Weather Forecast
${
  weatherData
    ? `
**Condition:** ${weatherData.current.condition.text}
**Temperature:** ${weatherData.current.temp_c}°C
**Humidity:** ${weatherData.current.humidity}%
**Wind:** ${weatherData.current.wind_kph} km/h
`
    : "Weather information not available"
}

---

## ✈️ Flight Information
${
  selectedFlight
    ? `
**Airline:** ${selectedFlight.airline}
**Flight:** ${selectedFlight.flightNumber}
**Route:** ${selectedFlight.departure.airport} → ${
        selectedFlight.arrival.airport
      }
**Departure:** ${
        selectedFlight.departure.time.split("T")[1]?.slice(0, 5) || "--:--"
      }
**Duration:** ${selectedFlight.duration}
**Class:** Economy
**Price:** **₹${selectedFlight.price}**
`
    : "No flight selected"
}

---

## 🏨 Accommodation
${
  hotelToUse
    ? `
**Hotel:** ${hotelToUse.name}
**Location:** ${hotelToUse.location}
**Rating:** ${hotelToUse.rating}/5 ⭐
**Review Score:** ${hotelToUse.reviewScore}/10
**Amenities:** ${hotelToUse.amenities?.join(", ") || "N/A"}
**Nights:** ${nights} nights
**Price per night:** ₹${hotelToUse.pricePerNight}
**Total:** **₹${hotelCost}**
`
    : "No hotel selected"
}

---

## 💰 **Total Estimated Cost**
${selectedFlight ? `• Flight: **₹${flightCost}**` : ""}
${hotelToUse ? `\n• Hotel (${nights} nights): **₹${hotelCost}**` : ""}
${selectedFlight || hotelToUse ? `\n\n### **🎯 Total: ₹${totalCost}**` : ""}

---

## 📝 **Next Steps**
1. Double-check visa requirements
2. Book your selected flight
3. ${hotelToUse ? "Confirm hotel reservation" : "Find accommodation"}
4. Purchase travel insurance
5. Pack according to weather forecast

---

### 🎉 **Your trip is planned!** Need anything else?`,
                isStreaming: false,
              }
            : msg
        )
      );
      setIsStreaming(false);
    }, 1500);
  };

  const generateTripSummary = () => {
    generateTripSummaryWithHotel();
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    addMessage(input.trim(), "user");
    setInput("");

    const userInput = input.trim().toLowerCase();

    // Check if user is providing departure city during flight search step
    if (
      currentStep === "flights" &&
      !userInput.includes("plan") &&
      !userInput.includes("trip")
    ) {
      // This is likely a departure city
      searchForFlights(input.trim());
      return;
    }

    // Check if it's a trip planning request
    const tripKeywords = [
      "plan trip to",
      "visit",
      "go to",
      "travel to",
      "flight to",
      "hotel in",
    ];
    const isTripRequest = tripKeywords.some((keyword) =>
      userInput.includes(keyword)
    );

    if (isTripRequest) {
      // Extract destination
      let destination = "";
      for (const keyword of tripKeywords) {
        if (userInput.includes(keyword)) {
          destination = userInput.split(keyword)[1]?.trim();
          break;
        }
      }

      if (!destination) {
        destination = userInput
          .replace(/plan|trip|to|visit|go|travel|flight|hotel|in/gi, "")
          .trim();
      }

      if (destination) {
        startWeatherCheck(destination);
      } else {
        addMessage(
          "Please specify a destination. For example: 'Plan trip to Paris' or 'I want to visit Tokyo'"
        );
      }
    } else {
      // Use AI for other queries
      setIsStreaming(true);
      const aiMessage = addMessage("", "model", { isStreaming: true });

      await sendUserMessage(
        userInput,
        (text, done) => handleStreamUpdate(text, done, aiMessage.id),
        async (toolCall) => {
          // Handle tool calls from AI
          const toolName = toolCall.name;
          const args = (toolCall.args || {}) as Record<string, any>;

          if (toolName === "get_current_weather" && args.location) {
            // Remove streaming message and start weather check
            setMessages((prev) => prev.filter((m) => m.id !== aiMessage.id));
            startWeatherCheck(args.location);
          }
        }
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: generateId(),
        role: "model",
        content:
          '👋 **Welcome to TripGenius AI** ✈️🏨🌤️\n\nI\'ll guide you through planning your perfect trip step by step.\n\n**Just tell me:**\n• Where you want to go\n• When you want to travel\n• How many people\n\nOr try: "Plan trip to Paris"',
        timestamp: new Date(),
      },
    ]);
    setInput("");
    setCurrentDestination("");
    setTripDetails({ destination: "", guests: 2 });
    setCurrentStep("weather");
    setSelectedFlight(null);
    setSelectedHotel(null);
    setWeatherData(null);
    setIsStreaming(false);
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
    setTimeout(() => {
      handleSend();
    }, 100);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-white">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-3 max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900 text-lg">TripGenius AI</h1>
              <p className="text-xs text-gray-500">Step-by-Step Trip Planner</p>
            </div>
          </div>

          {currentDestination && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full border border-blue-100">
              <MapPin className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-blue-700">
                {currentDestination}
              </span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          )}

          <button
            onClick={handleClearChat}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            New Trip
          </button>
        </div>
      </header>

      {/* Progress Indicator */}
      {currentDestination && (
        <div className="sticky top-[60px] z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <div
                  className={`flex items-center gap-1 ${
                    currentStep === "weather"
                      ? "text-blue-600 font-medium"
                      : "text-gray-500"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      currentStep === "weather" ? "bg-blue-100" : "bg-gray-100"
                    }`}
                  >
                    <CloudSun className="w-3 h-3" />
                  </div>
                  <span>Weather</span>
                </div>

                <div className="w-8 h-0.5 bg-gray-300"></div>

                <div
                  className={`flex items-center gap-1 ${
                    ["flights", "hotel_decision", "hotels", "summary"].includes(
                      currentStep
                    )
                      ? "text-blue-600 font-medium"
                      : "text-gray-500"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      [
                        "flights",
                        "hotel_decision",
                        "hotels",
                        "summary",
                      ].includes(currentStep)
                        ? "bg-blue-100"
                        : "bg-gray-100"
                    }`}
                  >
                    <Plane className="w-3 h-3" />
                  </div>
                  <span>Flights</span>
                </div>

                <div className="w-8 h-0.5 bg-gray-300"></div>

                <div
                  className={`flex items-center gap-1 ${
                    ["hotel_decision", "hotels", "summary"].includes(
                      currentStep
                    )
                      ? "text-blue-600 font-medium"
                      : "text-gray-500"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      ["hotel_decision", "hotels", "summary"].includes(
                        currentStep
                      )
                        ? "bg-blue-100"
                        : "bg-gray-100"
                    }`}
                  >
                    <Hotel className="w-3 h-3" />
                  </div>
                  <span>Hotels</span>
                </div>

                <div className="w-8 h-0.5 bg-gray-300"></div>

                <div
                  className={`flex items-center gap-1 ${
                    currentStep === "summary"
                      ? "text-blue-600 font-medium"
                      : "text-gray-500"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      currentStep === "summary" ? "bg-blue-100" : "bg-gray-100"
                    }`}
                  >
                    <span className="text-xs">📋</span>
                  </div>
                  <span>Summary</span>
                </div>
              </div>

              {selectedFlight && (
                <div className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                  Flight: ₹{selectedFlight.price}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 overflow-hidden">
        <div className="h-full max-w-3xl mx-auto px-4 pt-6 pb-24">
          {/* Welcome message */}
          {messages.length <= 1 && (
            <div className="text-center mb-8 animate-fade-in-up">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl mb-6"></div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                Plan Your Perfect Trip
              </h2>
              <p className="text-gray-600 mb-8">
                I&apos;ll guide you through each step with real-time data
              </p>
            </div>
          )}

          {/* Messages Container */}
          <div className="space-y-6 pb-4 scrollbar-thin overflow-y-auto max-h-[calc(100vh-180px)]">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onSelectFlight={(messageId, flightId) =>
                  handleFlightSelection(flightId, messageId)
                }
                onSelectHotel={(messageId, hotelId) =>
                  handleHotelSelection(hotelId, messageId)
                }
                onHotelDecision={(messageId, includeHotels) =>
                  handleHotelDecision(includeHotels, messageId)
                }
              />
            ))}

            {isStreaming && !messages.some((m) => m.isStreaming) && (
              <div className="flex justify-start animate-fade-in-up">
                <div className="bg-white px-4 py-3 rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-150"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-300"></div>
                    </div>
                    <span className="text-sm text-gray-600">
                      {currentStep === "weather" && "Checking weather..."}
                      {currentStep === "flights" && "Searching flights..."}
                      {currentStep === "hotels" && "Finding hotels..."}
                      {currentStep === "summary" && "Generating summary..."}
                      {!currentStep && "Thinking..."}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      </main>

      {/* Input Area */}
      <footer className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white to-transparent pt-8 pb-4">
        <div className="max-w-3xl mx-auto px-4">
          {/* Quick Suggestions */}
          {!currentDestination && (
            <div className="flex flex-wrap gap-2 mb-3 justify-center">
              <button
                onClick={() => handleQuickAction("Plan trip to Bali")}
                className="px-3 py-1.5 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full transition-colors border border-blue-100"
              >
                🌴 Bali Getaway
              </button>
              <button
                onClick={() => handleQuickAction("Flights to London")}
                className="px-3 py-1.5 text-xs bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-full transition-colors border border-purple-100"
              >
                🇬🇧 London Trip
              </button>
              <button
                onClick={() => handleQuickAction("Weather in Dubai")}
                className="px-3 py-1.5 text-xs bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-full transition-colors border border-amber-100"
              >
                🌇 Dubai Weather
              </button>
            </div>
          )}

          {/* Input Box */}
          <div className="relative">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
              placeholder={
                currentStep === "flights"
                  ? "Enter your departure city (e.g., New York, LAX)..."
                  : "Where would you like to go? (e.g., 'Plan trip to Paris')"
              }
              className="w-full pl-5 pr-12 py-4 rounded-xl border border-gray-300 bg-white shadow-sm 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                       disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 
                         p-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg 
                         hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 
                         disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
            >
              {isStreaming ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ChatInterface;
