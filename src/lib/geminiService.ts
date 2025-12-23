// src/lib/geminiService.ts
import {
  GoogleGenAI,
  Chat,
  FunctionDeclaration,
  Type,
  Tool,
  FunctionCall,
} from "@google/genai";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });

// Define all tools for trip planning
const weatherTool: FunctionDeclaration = {
  name: "get_current_weather",
  description:
    "Get the current weather for a specific location. Always use this tool when the user asks about weather or starts planning a trip.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      location: {
        type: Type.STRING,
        description: "The city and country, e.g. London, UK or Tokyo, JP",
      },
    },
    required: ["location"],
  },
};

const flightTool: FunctionDeclaration = {
  name: "search_flights",
  description:
    "Search for available flights between two cities on a specific date. Use this automatically after weather check for trip planning.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      departure: {
        type: Type.STRING,
        description:
          "Departure airport code or city name, e.g. JFK or New York",
      },
      arrival: {
        type: Type.STRING,
        description: "Arrival airport code or city name, e.g. CDG or Paris",
      },
      date: {
        type: Type.STRING,
        description:
          "Travel date in YYYY-MM-DD format. Use tomorrow's date if not specified.",
      },
    },
    required: ["departure", "arrival", "date"],
  },
};

const hotelTool: FunctionDeclaration = {
  name: "search_hotels",
  description:
    "Search for available hotels in a specific location for given dates. Use this when user wants hotel search.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      location: {
        type: Type.STRING,
        description: "City or destination name, e.g. Paris, France",
      },
      checkin: {
        type: Type.STRING,
        description: "Check-in date in YYYY-MM-DD format",
      },
      checkout: {
        type: Type.STRING,
        description: "Check-out date in YYYY-MM-DD format",
      },
      guests: {
        type: Type.NUMBER,
        description: "Number of guests, default is 2",
      },
    },
    required: ["location", "checkin", "checkout", "guests"],
  },
};

const tools: Tool[] = [
  { functionDeclarations: [weatherTool, flightTool, hotelTool] },
];

const systemInstruction = `
You are TripGenius AI, a specialized trip planning assistant. You help users plan complete trips with weather, flights, and hotels.

CORE WORKFLOW:
1. USER STARTS: User mentions a destination (e.g., "Plan trip to Paris")
2. WEATHER CHECK: Immediately use get_current_weather for that location
3. FLIGHT SEARCH: After weather, automatically ask for departure city if not provided, then use search_flights with default dates (tomorrow to 4 days later)
4. HOTEL DECISION: After user selects a flight, ask "Search for hotels in your destination?" with Yes/Skip buttons
5. HOTEL SEARCH: If user clicks Yes, automatically use search_hotels with appropriate dates
6. FINAL SUMMARY: After hotel selection or skip, provide complete trip summary

RULES:
1. Always start with weather for the destination
2. For flights, ask for departure city if not in initial message
3. Use tomorrow's date as departure date if not specified
4. After flight selection, show hotel decision buttons
5. After hotel decision, proceed automatically to next step
6. In summary, include all selected items with total cost
7. Be concise, friendly, and professional

RESPONSE FORMAT:
- Stream responses gradually
- Present options clearly
- Ask one question at a time
- Guide user through each step
`;

let chatSession: Chat | null = null;

export const initializeChat = () => {
  chatSession = ai.chats.create({
    model: "gemini-2.5-flash-lite",
    config: {
      systemInstruction,
      tools,
      temperature: 0.7,
    },
  });
};

export type StreamCallback = (chunkText: string, done: boolean) => void;
export type ToolCallCallback = (toolCall: FunctionCall) => void;

const processStream = async (
  result: any,
  onStream: StreamCallback,
  onToolCall: ToolCallCallback
) => {
  let functionCallFound: FunctionCall | null = null;

  try {
    for await (const chunk of result) {
      const text = chunk.text;
      if (text) {
        onStream(text, false);
      }

      const fc = chunk.functionCalls;
      if (fc && fc.length > 0) {
        functionCallFound = fc[0];
      }
    }
  } catch (error) {
    console.error("Stream processing error:", error);
    throw error;
  }

  if (functionCallFound) {
    onToolCall(functionCallFound);
  } else {
    onStream("", true);
  }
};

export const sendUserMessage = async (
  message: string,
  onStream: StreamCallback,
  onToolCall: ToolCallCallback
) => {
  if (!chatSession) initializeChat();
  if (!chatSession) throw new Error("Failed to initialize chat session");

  try {
    const result = await chatSession.sendMessageStream({ message });
    await processStream(result, onStream, onToolCall);
  } catch (error) {
    console.error("Gemini Error:", error);
    chatSession = null;
    onStream(
      "\n[System]: Sorry, I encountered an error. Please try again.",
      true
    );
  }
};

export const sendToolResponse = async (
  id: string,
  name: string,
  response: any,
  onStream: StreamCallback,
  onToolCall: ToolCallCallback
) => {
  if (!chatSession) throw new Error("No active chat session");

  try {
    const result = await chatSession.sendMessageStream({
      message: [
        {
          functionResponse: {
            id: id,
            name: name,
            response: response,
          },
        },
      ],
    });
    await processStream(result, onStream, onToolCall);
  } catch (error) {
    console.error("Gemini Tool Response Error:", error);
    chatSession = null;
    onStream(
      "\n[System]: Sorry, I encountered an error processing the tool response.",
      true
    );
  }
};

export const continueChat = async (
  onStream: StreamCallback,
  onToolCall: ToolCallCallback
) => {
  if (!chatSession) throw new Error("No active chat session");

  try {
    // Send a continuation message to get the next step
    const result = await chatSession.sendMessageStream({
      message: "Please continue with the next step in trip planning.",
    });
    await processStream(result, onStream, onToolCall);
  } catch (error) {
    console.error("Gemini Continue Error:", error);
  }
};
