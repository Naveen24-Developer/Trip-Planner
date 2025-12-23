import { NextRequest, NextResponse } from "next/server";

const MAKCORPS_API_KEY =
  process.env.NEXT_PUBLIC_MAKCORPS_API_KEY || "6571c870c2a0a227d4a33ddc";
const MAKCORPS_BASE = "https://api.makcorps.com/";

const headers = {
  accept: "application/json",
  "Content-Type": "application/json",
};

// Helper function to get city code
async function getCityCode(location: string): Promise<string> {
  try {
    console.log(`🔍 [Server] Fetching city code for: ${location}`);

    // Extract just the city name if it contains country
    const cityName = location.split(",")[0].trim();
    const url = new URL(`${MAKCORPS_BASE}/mapping`);
    url.searchParams.set("city", cityName);

    console.log(`📍 [Server] Mapping URL: ${url.toString()}`);

    const res = await fetch(url.toString(), {
      method: "GET",
      headers,
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.warn(
        `⚠️ [Server] City mapping failed: ${res.status} ${res.statusText}`
      );
      console.warn(`📋 [Server] Response: ${errorText}`);
      console.log(`✓ [Server] Using fallback city code: ${cityName}`);
      return cityName;
    }

    const json = await res.json();
    console.log(`✓ [Server] Mapping Response:`, json);

    const cityCode = json?.city_code || json?.code || json?.id;
    if (cityCode) {
      console.log(`✓ [Server] City code found: ${cityCode}`);
      return cityCode.toString();
    } else {
      console.warn(`⚠️ [Server] No city code in response for: ${location}`);
      console.log(`✓ [Server] Using fallback city code: ${cityName}`);
      return cityName;
    }
  } catch (error) {
    console.warn(`⚠️ [Server] City code fetch error:`, error);
    const cityName = location.split(",")[0].trim();
    console.log(`✓ [Server] Using fallback city code: ${cityName}`);
    return cityName;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, checkin, checkout, guests } = body;

    console.log("\n========== [SERVER] HOTEL SEARCH START ==========");
    console.log(`📍 Location: ${location}`);
    console.log(`📅 Check-in: ${checkin}`);
    console.log(`📅 Check-out: ${checkout}`);
    console.log(`👥 Guests: ${guests}`);

    // Get city code (always returns a value with fallback)
    const cityCode = await getCityCode(location);

    // Build search payload
    const searchPayload = {
      location,
      city_code: cityCode,
      checkin,
      checkout,
      adults: guests,
      children: 0,
      rooms: 1,
      currency: "INR",
      locale: "en_IN",
      limit: 10,
      offset: 0,
    };

    console.log(
      `📤 [Server] Search Payload:`,
      JSON.stringify(searchPayload, null, 2)
    );

    // Call MakCorps API from server
    const res = await fetch(`${MAKCORPS_BASE}/hotels/search`, {
      method: "POST",
      headers: {
        ...headers,
        Authorization: `Bearer ${MAKCORPS_API_KEY}`,
        "x-api-key": MAKCORPS_API_KEY,
      },
      body: JSON.stringify(searchPayload),
    });

    console.log(
      `📩 [Server] API Response Status: ${res.status} ${res.statusText}`
    );

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`❌ [Server] MakCorps hotel search failed: ${res.status}`);
      console.error(`📋 [Server] Error Response: ${errorText}`);

      // Return fallback mock data
      console.log(`⚠️ [Server] Using mock hotel data for demo`);
      const mockHotels = getMockHotels(location, guests || 2);
      return NextResponse.json(
        { success: true, data: mockHotels, isMock: true },
        { status: 200 }
      );
    }

    const json = await res.json();
    console.log(`✓ [Server] API Response:`, JSON.stringify(json, null, 2));

    const hotels = json?.data || json?.hotels || json?.results;

    if (!hotels || hotels.length === 0) {
      console.warn(`⚠️ [Server] No hotels found in response for: ${location}`);
      const mockHotels = getMockHotels(location, guests || 2);
      return NextResponse.json(
        { success: true, data: mockHotels, isMock: true },
        { status: 200 }
      );
    }

    console.log(`✓ [Server] Found ${hotels.length} hotels`);

    const transformedHotels = hotels.map((hotel: any, idx: number) => {
      const pricePerNight =
        hotel.price_per_night ||
        hotel.rate?.nightly ||
        hotel.min_rate ||
        Math.random() * 5000 + 1000;

      return {
        id: hotel.hotel_id || hotel.id || `hotel-${idx}-${Date.now()}`,
        name:
          hotel.name || hotel.hotel_name || `Hotel ${idx + 1} in ${location}`,
        location: hotel.address || hotel.location || location,
        rating:
          hotel.rating ||
          hotel.star_rating ||
          (Math.random() * 2 + 3).toFixed(1),
        reviewScore:
          hotel.review_score ||
          hotel.guest_rating ||
          (Math.random() * 2 + 8).toFixed(1),
        reviewCount:
          hotel.review_count || Math.floor(Math.random() * 1000) + 100,
        pricePerNight: Math.round(pricePerNight),
        currency: hotel.currency || "INR",
        imageUrl:
          hotel.image_url ||
          hotel.images?.[0] ||
          `https://picsum.photos/400/300?random=${idx}`,
        amenities: hotel.amenities?.slice(0, 4) ||
          extractAmenities(hotel) || [
            "Free WiFi",
            "Breakfast Included",
            "Air Conditioning",
            "Swimming Pool",
          ],
      };
    });

    console.log(
      `✓ [Server] Successfully transformed ${transformedHotels.length} hotels`
    );
    console.log("========== [SERVER] HOTEL SEARCH END ==========\n");

    return NextResponse.json(
      { success: true, data: transformedHotels, isMock: false },
      { status: 200 }
    );
  } catch (error) {
    console.error(`❌ [Server] Hotel search error:`, error);
    console.log(
      "========== [SERVER] HOTEL SEARCH END (WITH ERROR) ==========\n"
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to search hotels",
      },
      { status: 500 }
    );
  }
}

// Helper function to extract amenities
function extractAmenities(hotel: any): string[] {
  const amenities: Set<string> = new Set();

  if (hotel.amenities && Array.isArray(hotel.amenities)) {
    hotel.amenities.slice(0, 4).forEach((amenity: any) => {
      if (typeof amenity === "string") {
        amenities.add(amenity);
      } else if (amenity.name) {
        amenities.add(amenity.name);
      }
    });
  }

  if (amenities.size === 0) {
    return ["Free WiFi", "Breakfast", "Air Conditioning", "24/7 Front Desk"];
  }

  return Array.from(amenities);
}

// Mock hotel data
function getMockHotels(location: string, guests: number = 2) {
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

  return mockHotels.map((hotel) => ({
    ...hotel,
    pricePerNight: Math.round(hotel.pricePerNight * (guests / 2)),
  }));
}
