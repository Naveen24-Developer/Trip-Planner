// src/lib/flightService.ts
import { FlightOption } from "./types";

const API_KEY = process.env.NEXT_PUBLIC_AVIATIONSTACK_API_KEY;
const BASE_URL = "https://api.aviationstack.com/v1/flights";

export interface FlightSearchParams {
  departure: string;
  arrival: string;
  date: string;
}

export const searchFlights = async (
  params: FlightSearchParams
): Promise<FlightOption[]> => {
  try {
    if (!API_KEY) {
      console.error("AviationStack API key missing");
      return getMockFlights(params);
    }

    // FREE PLAN SAFE REQUEST
    const url = `${BASE_URL}?access_key=${API_KEY}&limit=5`;

    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) {
      console.error("API Error:", response.status);
      return getMockFlights(params);
    }

    const json = await response.json();

    if (!json.data || json.data.length === 0) {
      return getMockFlights(params);
    }

    return json.data.map((flight: any, index: number) => ({
      id: `flight-${index}`,
      airline: flight.airline?.name || "Unknown Airline",
      flightNumber: flight.flight?.iata || "N/A",
      departure: {
        airport: flight.departure?.iata || params.departure,
        time: flight.departure?.scheduled || new Date().toISOString(),
        terminal: flight.departure?.terminal,
      },
      arrival: {
        airport: flight.arrival?.iata || params.arrival,
        time: flight.arrival?.scheduled || new Date().toISOString(),
        terminal: flight.arrival?.terminal,
      },
      duration: calculateDuration(
        flight.departure?.scheduled,
        flight.arrival?.scheduled
      ),
      price: Math.floor(Math.random() * 4000) + 6000,
      currency: "INR",
      seatsAvailable: true,
    }));
  } catch (error) {
    console.error("Flight search failed:", error);
    return getMockFlights(params);
  }
};

const calculateDuration = (dep?: string, arr?: string): string => {
  if (!dep || !arr) return "—";

  const d = new Date(dep).getTime();
  const a = new Date(arr).getTime();

  if (isNaN(d) || isNaN(a)) return "—";

  const diff = a - d;
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return `${h}h ${m}m`;
};

const getMockFlights = (params: FlightSearchParams): FlightOption[] => [
  {
    id: "mock-1",
    airline: "IndiGo",
    flightNumber: "6E-203",
    departure: { airport: params.departure, time: "2025-01-10T06:00:00Z" },
    arrival: { airport: params.arrival, time: "2025-01-10T08:30:00Z" },
    duration: "2h 30m",
    price: 5500,
    currency: "INR",
    seatsAvailable: true,
  },
];
