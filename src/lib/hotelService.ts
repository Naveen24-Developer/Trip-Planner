// src/lib/hotelService.ts
import { HotelOption } from "./types";

export interface HotelSearchParams {
  location: string;
  checkin: string;
  checkout: string;
  guests: number;
}

// Function to search hotels using server-side API route
export const searchHotels = async (
  params: HotelSearchParams
): Promise<HotelOption[]> => {
  console.log("\n========== HOTEL SEARCH START ==========");
  console.log(`📍 Location: ${params.location}`);
  console.log(`📅 Check-in: ${params.checkin}`);
  console.log(`📅 Check-out: ${params.checkout}`);
  console.log(`👥 Guests: ${params.guests}`);

  try {
    // Call the server-side API route instead of directly calling MakCorps
    const res = await fetch("/api/hotels/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        location: params.location,
        checkin: params.checkin,
        checkout: params.checkout,
        guests: params.guests,
      }),
    });

    console.log(`📩 API Response Status: ${res.status} ${res.statusText}`);

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      console.error(`❌ Hotel search failed: ${res.status}`);
      console.error(`📋 Error: ${errorData.error || "Unknown error"}`);

      // Return mock data as fallback
      console.log(`⚠️ Using mock hotel data for demo`);
      return getMockHotels(params.location, params.guests);
    }

    const data = await res.json();
    console.log(`✓ API Response:`, JSON.stringify(data, null, 2));

    const hotels = data?.data || [];

    if (!hotels || hotels.length === 0) {
      console.warn(`⚠️ No hotels found in response for: ${params.location}`);
      // Return mock data for demo
      return getMockHotels(params.location, params.guests);
    }

    console.log(`✓ Found ${hotels.length} hotels`);
    console.log(`✓ Successfully transformed ${hotels.length} hotels`);
    console.log("========== HOTEL SEARCH END ==========\n");

    return hotels as HotelOption[];
  } catch (error) {
    console.error(`❌ Hotel search failed:`, error);
    console.log("========== HOTEL SEARCH END (WITH ERROR) ==========\n");

    // Return mock data as fallback
    return getMockHotels(params.location, params.guests || 2);
  }
};

// Mock hotel data for demo/fallback
const getMockHotels = (location: string, guests: number = 2): HotelOption[] => {
  const mockHotels = [
    {
      id: `mock-1-${Date.now()}`,
      name: `Grand ${location} Hotel`,
      location: `${location} City Center`,
      rating: 4.5,
      reviewScore: 9.2,
      reviewCount: 1245,
      pricePerNight: Math.round(Math.random() * 4000 + 2000),
      currency: "INR",
      imageUrl: "https://picsum.photos/400/300?random=1",
      amenities: ["Free WiFi", "Swimming Pool", "Spa", "Restaurant"],
    },
    {
      id: `mock-2-${Date.now()}`,
      name: `${location} Plaza`,
      location: `${location} Downtown`,
      rating: 4.2,
      reviewScore: 8.7,
      reviewCount: 876,
      pricePerNight: Math.round(Math.random() * 3000 + 1500),
      currency: "INR",
      imageUrl: "https://picsum.photos/400/300?random=2",
      amenities: ["Free Breakfast", "Gym", "Business Center", "Free Parking"],
    },
    {
      id: `mock-3-${Date.now()}`,
      name: `Royal ${location} Inn`,
      location: `${location} Historic District`,
      rating: 3.8,
      reviewScore: 8.1,
      reviewCount: 543,
      pricePerNight: Math.round(Math.random() * 2500 + 1000),
      currency: "INR",
      imageUrl: "https://picsum.photos/400/300?random=3",
      amenities: ["Free WiFi", "Airport Shuttle", "Laundry", "Room Service"],
    },
    {
      id: `mock-4-${Date.now()}`,
      name: `${location} Garden Suites`,
      location: `${location} Suburbs`,
      rating: 4.7,
      reviewScore: 9.5,
      reviewCount: 2103,
      pricePerNight: Math.round(Math.random() * 6000 + 3000),
      currency: "INR",
      imageUrl: "https://picsum.photos/400/300?random=4",
      amenities: ["Luxury Spa", "Fine Dining", "Pool", "Concierge"],
    },
  ];

  // Adjust price based on number of guests
  return mockHotels.map((hotel) => ({
    ...hotel,
    pricePerNight: Math.round(hotel.pricePerNight * (guests / 2)),
  }));
};
