import {
  users,
  cruiseLines,
  ships,
  destinations,
  cruiseItineraries,
  cruiseSailings,
  cabinCategories,
  sailingCabinPrices,
  bookings,
  itineraryPorts,
  bloggers,
  blogs,
  chatMessages,
  chatbotQA,
  cruiseActivitySchedules,
  shipNewspapers,
  type User,
  type UpsertUser,
  type CruiseLine,
  type Ship,
  type Destination,
  type CruiseItinerary,
  type CruiseSailing,
  type CabinCategory,
  type SailingCabinPrice,
  type Booking,
  type Blogger,
  type Blog,
  type ChatMessage,
  type InsertCruiseLine,
  type InsertShip,
  type InsertDestination,
  type InsertCruiseItinerary,
  type InsertCruiseSailing,
  type InsertBooking,
  type InsertBlogger,
  type InsertBlog,
  type InsertChatMessage,
  type ChatbotQA,
  type InsertChatbotQA,
  type CruiseActivitySchedule,
  type InsertCruiseActivitySchedule,
  type ShipNewspaper,
  type InsertShipNewspaper,
  type ItineraryPort,
  type InsertItineraryPort,
  siteSettings,
  type SiteSetting,
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, and, or, gte, lte, desc, asc, like, inArray } from "drizzle-orm";
import { MemStorage } from "./memStorage";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  isUserAdmin(userId: string): Promise<boolean>;
  updateUserPreferences(userId: string, language: string, currency: string): Promise<User>;

  // Cruise search and display
  searchCruises(params: SearchCruisesParams): Promise<CruiseSearchResult[]>;
  getFeaturedCruises(): Promise<CruiseSearchResult[]>;
  getCruiseDetails(sailingId: string): Promise<CruiseDetailsResult | undefined>;

  // Booking operations
  createBooking(booking: InsertBooking): Promise<Booking>;
  getUserBookings(userId: string): Promise<BookingResult[]>;
  getAllBookings(): Promise<BookingResult[]>;
  getBookingById(bookingId: string): Promise<BookingResult | undefined>;
  updateBooking(bookingId: string, data: Partial<InsertBooking>): Promise<Booking>;
  deleteBooking(bookingId: string): Promise<void>;

  // Data management
  getCruiseLines(): Promise<CruiseLine[]>;
  getDestinations(): Promise<Destination[]>;
  getRegions(): Promise<string[]>;

  // Admin operations
  createCruiseLine(data: InsertCruiseLine): Promise<CruiseLine>;
  updateCruiseLine(id: string, data: Partial<InsertCruiseLine>): Promise<CruiseLine>;
  deleteCruiseLine(id: string): Promise<void>;

  createShip(data: InsertShip): Promise<Ship>;
  updateShip(id: string, data: Partial<InsertShip>): Promise<Ship>;
  deleteShip(id: string): Promise<void>;
  getShips(): Promise<Ship[]>;

  createDestination(data: InsertDestination): Promise<Destination>;
  updateDestination(id: string, data: Partial<InsertDestination>): Promise<Destination>;
  deleteDestination(id: string): Promise<void>;

  createCruiseItinerary(data: InsertCruiseItinerary): Promise<CruiseItinerary>;
  updateCruiseItinerary(id: string, data: Partial<InsertCruiseItinerary>): Promise<CruiseItinerary>;
  deleteCruiseItinerary(id: string): Promise<void>;
  getCruiseItineraries(): Promise<CruiseItinerary[]>;

  createCruiseSailing(data: InsertCruiseSailing): Promise<CruiseSailing>;
  updateCruiseSailing(id: string, data: Partial<InsertCruiseSailing>): Promise<CruiseSailing>;
  deleteCruiseSailing(id: string): Promise<void>;
  getAllCruiseSailings(): Promise<CruiseSailing[]>;

  // Cruise import operations
  importCruiseFromExtractedData(data: any): Promise<{ itineraryId: string; sailingId: string }>;

  // Blogger operations
  createBlogger(data: InsertBlogger): Promise<Blogger>;
  updateBlogger(id: string, data: Partial<InsertBlogger>): Promise<Blogger>;
  deleteBlogger(id: string): Promise<void>;
  getBloggers(): Promise<Blogger[]>;
  getBloggersByCountry(country: string): Promise<Blogger[]>;

  // Blog operations
  createBlog(data: InsertBlog): Promise<Blog>;
  updateBlog(id: string, data: Partial<InsertBlog>): Promise<Blog>;
  deleteBlog(id: string): Promise<void>;
  getBlogs(limit?: number): Promise<Blog[]>;
  getBlogsByBlogger(bloggerId: string): Promise<Blog[]>;

  // Chat message operations
  saveChatMessage(data: InsertChatMessage): Promise<ChatMessage>;
  getUserChatHistory(userId: string, limit?: number): Promise<ChatMessage[]>;

  // Chatbot Q&A operations (admin)
  createChatbotQA(data: InsertChatbotQA): Promise<ChatbotQA>;
  updateChatbotQA(id: string, data: Partial<InsertChatbotQA>): Promise<ChatbotQA>;
  deleteChatbotQA(id: string): Promise<void>;
  getChatbotQA(): Promise<ChatbotQA[]>;
  searchChatbotQA(query: string): Promise<ChatbotQA[]>;

  // Cruise activity schedule operations
  createActivitySchedule(data: InsertCruiseActivitySchedule): Promise<CruiseActivitySchedule>;
  getActivitySchedulesByBooking(bookingId: string): Promise<CruiseActivitySchedule[]>;
  updateActivitySchedule(id: string, data: Partial<InsertCruiseActivitySchedule>): Promise<CruiseActivitySchedule>;
  deleteActivitySchedule(id: string): Promise<void>;

  // Ship newspaper operations
  createShipNewspaper(data: InsertShipNewspaper): Promise<ShipNewspaper>;
  updateShipNewspaper(id: string, data: Partial<InsertShipNewspaper>): Promise<ShipNewspaper>;
  deleteShipNewspaper(id: string): Promise<void>;
  getNewspapersBySailing(sailingId: string): Promise<ShipNewspaper[]>;
  getNewspaperByDay(sailingId: string, day: number): Promise<ShipNewspaper | undefined>;

  // Itinerary ports operations
  getItineraryPorts(itineraryId: string): Promise<ItineraryPort[]>;
  createItineraryPort(data: InsertItineraryPort): Promise<ItineraryPort>;
  updateItineraryPort(id: string, data: Partial<InsertItineraryPort>): Promise<ItineraryPort>;
  deleteItineraryPort(id: string): Promise<void>;
  getAllItineraryPorts(): Promise<ItineraryPort[]>;

  // Stripe operations
  getProduct(productId: string): Promise<any>;
  getPrice(priceId: string): Promise<any>;
  updateUserStripeInfo(userId: string, stripeInfo: { stripeCustomerId?: string; stripeSubscriptionId?: string }): Promise<User>;

  // System Settings
  getSiteSettings(): Promise<SiteSetting[]>;
  updateSiteSetting(key: string, value: string): Promise<SiteSetting>;
  getSiteSetting(key: string): Promise<string | undefined>;
}

export interface SearchCruisesParams {
  destination?: string;
  region?: string;
  cruiseType?: 'Ocean' | 'River';
  cruiseLineId?: string;
  departureDate?: string;
  duration?: number;
  maxPrice?: number;
  isSpecialOffer?: boolean;
  sortBy?: 'price' | 'departureDate' | 'duration';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  // Added fields from upstream usage
  query?: string;
  itineraryId?: string;
}

export interface CruiseSearchResult {
  id: string;
  name: string;
  description: string;
  cruiseLine: string;
  cruiseLineCode: string;
  shipName: string;
  duration: number;
  region: string;
  cruiseType: string;
  departureDate: string;
  returnDate: string;
  departurePort: string;
  basePrice: string;
  currency: string;
  isSpecialOffer: boolean;
  discountPercentage: number;
  images: string[];
  tags: string[];
  highlights: string[];
  availableSlots: number;
}

export interface CruiseDetailsResult extends CruiseSearchResult {
  shipDetails: {
    capacity: number;
    yearBuilt: number;
    description: string;
    amenities: string[];
    images: string[];
  };
  itinerary: {
    day: number;
    destination: string;
    arrivalTime?: string;
    departureTime?: string;
    isSeaDay: boolean;
    activities: string[];
  }[];
  cabinCategories: {
    id: string;
    name: string;
    description: string;
    maxOccupancy: number;
    price: string;
    availableCabins: number;
    amenities: string[];
    images: string[];
  }[];
  inclusions: string[];
}

export interface BookingResult {
  id: string;
  sailingId: string;
  bookingReference: string;
  status: string;
  totalPrice: string;
  currency: string;
  adults: number;
  children: number;
  infants: number;
  userId: string;
  cruise: {
    name: string;
    cruiseLine: string;
    shipName: string;
    departureDate: string;
    returnDate: string;
    departurePort: string;
  };
  cabin: {
    name: string;
    description: string;
  };
  createdAt: string;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async isUserAdmin(userId: string): Promise<boolean> {
    const [user] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
    return user?.role === 'admin';
  }

  async updateUserPreferences(userId: string, language: string, currency: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ language, currency, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Cruise search and display
  async searchCruises(params: SearchCruisesParams): Promise<CruiseSearchResult[]> {
    const {
      destination,
      region,
      cruiseType,
      cruiseLineId,
      departureDate,
      duration,
      maxPrice,
      isSpecialOffer,
      sortBy = 'departureDate',
      sortOrder = 'asc',
      limit = 20,
      offset = 0,
    } = params;

    const query = db
      .select({
        id: cruiseSailings.id,
        name: cruiseItineraries.name,
        description: sql<string>`COALESCE(${cruiseItineraries.description}, '')`,
        cruiseLine: cruiseLines.name,
        cruiseLineCode: cruiseLines.code,
        shipName: ships.name,
        duration: cruiseItineraries.duration,
        region: cruiseItineraries.region,
        cruiseType: cruiseItineraries.cruiseType,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePort: destinations.name,
        basePrice: cruiseSailings.basePrice,
        currency: cruiseSailings.currency,
        isSpecialOffer: sql<boolean>`COALESCE(${cruiseSailings.isSpecialOffer}, false)`,
        discountPercentage: sql<number>`COALESCE(${cruiseSailings.discountPercentage}, 0)`,
        images: sql<string[]>`COALESCE(${cruiseItineraries.images}, ARRAY[]::text[])`,
        tags: sql<string[]>`COALESCE(${cruiseItineraries.tags}, ARRAY[]::text[])`,
        highlights: sql<string[]>`COALESCE(${cruiseItineraries.highlights}, ARRAY[]::text[])`,
        availableSlots: cruiseSailings.availableSlots,
      })
      .from(cruiseSailings)
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .where(
        and(
          eq(cruiseItineraries.isActive, true),
          eq(cruiseSailings.isVisible, true), // Only show visible sailings
          gte(cruiseSailings.departureDate, new Date().toISOString().split('T')[0]),
          region ? eq(cruiseItineraries.region, region) : undefined,
          cruiseType ? eq(cruiseItineraries.cruiseType, cruiseType) : undefined,
          cruiseLineId ? eq(cruiseItineraries.cruiseLineId, cruiseLineId) : undefined,
          departureDate ? gte(cruiseSailings.departureDate, departureDate) : undefined,
          duration ? eq(cruiseItineraries.duration, duration) : undefined,
          maxPrice ? lte(cruiseSailings.basePrice, maxPrice.toString()) : undefined,
          isSpecialOffer !== undefined ? eq(cruiseSailings.isSpecialOffer, isSpecialOffer) : undefined,
          destination ? like(destinations.name, `%${destination}%`) : undefined,
        )
      )
      .orderBy(
        sortOrder === 'desc'
          ? desc(sortBy === 'price' ? cruiseSailings.basePrice :
            sortBy === 'duration' ? cruiseItineraries.duration :
              cruiseSailings.departureDate)
          : asc(sortBy === 'price' ? cruiseSailings.basePrice :
            sortBy === 'duration' ? cruiseItineraries.duration :
              cruiseSailings.departureDate)
      )
      .limit(limit)
      .offset(offset);

    return await query;
  }

  async getFeaturedCruises(): Promise<CruiseSearchResult[]> {
    // Get all cruises (special offers first, then by departure date)
    const specialOffers = await this.searchCruises({
      isSpecialOffer: true,
      sortBy: 'departureDate',
      sortOrder: 'asc',
      limit: 12,
    });

    // If not enough special offers, get regular cruises too
    if (specialOffers.length < 12) {
      const regularCruises = await this.searchCruises({
        sortBy: 'departureDate',
        sortOrder: 'asc',
        limit: 24,
      });

      // Combine and remove duplicates
      const allIds = new Set(specialOffers.map(c => c.id));
      const additionalCruises = regularCruises.filter(c => !allIds.has(c.id));

      return [...specialOffers, ...additionalCruises].slice(0, 24);
    }

    return specialOffers;
  }

  async getCruiseDetails(sailingId: string): Promise<CruiseDetailsResult | undefined> {
    // Get basic cruise details
    const [sailing] = await db
      .select({
        id: cruiseSailings.id,
        itineraryId: cruiseSailings.itineraryId,
        name: cruiseItineraries.name,
        description: sql<string>`COALESCE(${cruiseItineraries.description}, '')`,
        cruiseLine: cruiseLines.name,
        cruiseLineCode: cruiseLines.code,
        shipName: ships.name,
        duration: cruiseItineraries.duration,
        region: cruiseItineraries.region,
        cruiseType: cruiseItineraries.cruiseType,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePort: destinations.name,
        basePrice: cruiseSailings.basePrice,
        currency: cruiseSailings.currency,
        isSpecialOffer: sql<boolean>`COALESCE(${cruiseSailings.isSpecialOffer}, false)`,
        discountPercentage: sql<number>`COALESCE(${cruiseSailings.discountPercentage}, 0)`,
        images: sql<string[]>`COALESCE(${cruiseItineraries.images}, ARRAY[]::text[])`,
        tags: sql<string[]>`COALESCE(${cruiseItineraries.tags}, ARRAY[]::text[])`,
        highlights: sql<string[]>`COALESCE(${cruiseItineraries.highlights}, ARRAY[]::text[])`,
        availableSlots: cruiseSailings.availableSlots,
        inclusions: cruiseItineraries.inclusions,
        shipDetails: {
          capacity: ships.capacity,
          yearBuilt: ships.yearBuilt,
          description: ships.description,
          amenities: ships.amenities,
          images: ships.images,
        },
      })
      .from(cruiseSailings)
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .where(eq(cruiseSailings.id, sailingId));

    if (!sailing) return undefined;

    // Get itinerary details with destination info
    const itinerary = await db
      .select({
        dayNumber: itineraryPorts.dayNumber,
        destination: {
          name: destinations.name,
          latitude: destinations.latitude,
          longitude: destinations.longitude,
        },
        arrivalTime: itineraryPorts.arrivalTime,
        departureTime: itineraryPorts.departureTime,
        isSeaDay: itineraryPorts.isSeaDay,
        activities: itineraryPorts.activities,
        description: itineraryPorts.description,
        touristInfo: itineraryPorts.touristInfo,
        userPhotos: itineraryPorts.userPhotos,
      })
      .from(itineraryPorts)
      .innerJoin(destinations, eq(itineraryPorts.destinationId, destinations.id))
      .where(eq(itineraryPorts.itineraryId, sailing.itineraryId))
      .orderBy(asc(itineraryPorts.dayNumber));

    // Get cabin categories and prices
    const cabinCategoriesResult = await db
      .select({
        id: cabinCategories.id,
        name: cabinCategories.name,
        description: cabinCategories.description,
        maxOccupancy: cabinCategories.maxOccupancy,
        price: sailingCabinPrices.price,
        availableCabins: sailingCabinPrices.availableCabins,
        amenities: cabinCategories.amenities,
        images: cabinCategories.images,
      })
      .from(sailingCabinPrices)
      .innerJoin(cabinCategories, eq(sailingCabinPrices.cabinCategoryId, cabinCategories.id))
      .where(eq(sailingCabinPrices.sailingId, sailingId));

    return {
      ...sailing,
      shipDetails: {
        capacity: sailing.shipDetails.capacity || 0,
        yearBuilt: sailing.shipDetails.yearBuilt || 0,
        description: sailing.shipDetails.description || '',
        amenities: sailing.shipDetails.amenities || [],
        images: sailing.shipDetails.images || [],
      },
      itinerary: itinerary.map((port: any) => ({
        day: port.dayNumber,
        destination: {
          name: port.destination.name,
          latitude: port.destination.latitude || 0,
          longitude: port.destination.longitude || 0,
        },
        arrivalTime: port.arrivalTime || undefined,
        departureTime: port.departureTime || undefined,
        isSeaDay: port.isSeaDay || false,
        activities: port.activities || [],
        description: port.description || undefined,
        touristInfo: port.touristInfo || undefined,
        userPhotos: port.userPhotos || [],
      })),
      cabinCategories: cabinCategoriesResult.map((cat: any) => ({
        ...cat,
        description: cat.description || '',
        amenities: cat.amenities || [],
        images: cat.images || [],
      })),
      inclusions: sailing.inclusions || [],
    };
  }

  // Booking operations
  async createBooking(bookingData: InsertBooking): Promise<Booking> {
    const bookingReference = `TM${Date.now().toString().slice(-8)}${Math.random().toString(36).slice(-4).toUpperCase()}`;

    const [booking] = await db
      .insert(bookings)
      .values({
        ...bookingData,
        bookingReference,
      })
      .returning();

    return booking;
  }

  async getUserBookings(userId: string): Promise<BookingResult[]> {
    const userBookings = await db
      .select({
        id: bookings.id,
        sailingId: bookings.sailingId,
        bookingReference: bookings.bookingReference,
        status: bookings.status,
        totalPrice: bookings.totalPrice,
        currency: bookings.currency,
        adults: bookings.adults,
        children: bookings.children,
        infants: bookings.infants,
        userId: bookings.userId,
        cruiseName: cruiseItineraries.name,
        cruiseLine: cruiseLines.name,
        shipName: ships.name,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePort: destinations.name,
        cabinName: cabinCategories.name,
        cabinDescription: sql<string>`COALESCE(${cabinCategories.description}, '')`,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(cruiseSailings, eq(bookings.sailingId, cruiseSailings.id))
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .innerJoin(cabinCategories, eq(bookings.cabinCategoryId, cabinCategories.id))
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.createdAt));

    return userBookings.map((booking: any) => ({
      id: booking.id,
      sailingId: booking.sailingId,
      bookingReference: booking.bookingReference,
      status: booking.status,
      totalPrice: booking.totalPrice,
      currency: booking.currency,
      adults: booking.adults,
      children: booking.children || 0,
      infants: booking.infants || 0,
      userId: booking.userId,
      cruise: {
        name: booking.cruiseName,
        cruiseLine: booking.cruiseLine,
        shipName: booking.shipName,
        departureDate: booking.departureDate,
        returnDate: booking.returnDate,
        departurePort: booking.departurePort,
      },
      cabin: {
        name: booking.cabinName,
        description: booking.cabinDescription,
      },
      createdAt: booking.createdAt?.toISOString() || '',
    }));
  }

  async getAllBookings(): Promise<BookingResult[]> {
    const allBookings = await db
      .select({
        id: bookings.id,
        sailingId: bookings.sailingId,
        bookingReference: bookings.bookingReference,
        status: bookings.status,
        totalPrice: bookings.totalPrice,
        currency: bookings.currency,
        adults: bookings.adults,
        children: bookings.children,
        infants: bookings.infants,
        userId: bookings.userId,
        cruiseName: cruiseItineraries.name,
        cruiseLine: cruiseLines.name,
        shipName: ships.name,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePort: destinations.name,
        cabinName: cabinCategories.name,
        cabinDescription: sql<string>`COALESCE(${cabinCategories.description}, '')`,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(cruiseSailings, eq(bookings.sailingId, cruiseSailings.id))
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .innerJoin(cabinCategories, eq(bookings.cabinCategoryId, cabinCategories.id))
      .orderBy(desc(bookings.createdAt));

    return allBookings.map((booking: any) => ({
      id: booking.id,
      sailingId: booking.sailingId,
      bookingReference: booking.bookingReference,
      status: booking.status,
      totalPrice: booking.totalPrice,
      currency: booking.currency,
      adults: booking.adults,
      children: booking.children || 0,
      infants: booking.infants || 0,
      userId: booking.userId,
      cruise: {
        name: booking.cruiseName,
        cruiseLine: booking.cruiseLine,
        shipName: booking.shipName,
        departureDate: booking.departureDate,
        returnDate: booking.returnDate,
        departurePort: booking.departurePort,
      },
      cabin: {
        name: booking.cabinName,
        description: booking.cabinDescription,
      },
      createdAt: booking.createdAt?.toISOString() || '',
    }));
  }

  async getBookingById(bookingId: string): Promise<BookingResult | undefined> {
    const booking = await db
      .select({
        id: bookings.id,
        sailingId: bookings.sailingId,
        bookingReference: bookings.bookingReference,
        status: bookings.status,
        totalPrice: bookings.totalPrice,
        currency: bookings.currency,
        adults: bookings.adults,
        children: bookings.children,
        infants: bookings.infants,
        userId: bookings.userId,
        cruiseName: cruiseItineraries.name,
        cruiseLine: cruiseLines.name,
        shipName: ships.name,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePort: destinations.name,
        cabinName: cabinCategories.name,
        cabinDescription: sql<string>`COALESCE(${cabinCategories.description}, '')`,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(cruiseSailings, eq(bookings.sailingId, cruiseSailings.id))
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .innerJoin(cabinCategories, eq(bookings.cabinCategoryId, cabinCategories.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!booking || booking.length === 0) {
      return undefined;
    }

    const b = booking[0];
    return {
      id: b.id,
      sailingId: b.sailingId,
      bookingReference: b.bookingReference,
      status: b.status,
      totalPrice: b.totalPrice,
      currency: b.currency,
      adults: b.adults,
      children: b.children || 0,
      infants: b.infants || 0,
      userId: b.userId,
      cruise: {
        name: b.cruiseName,
        cruiseLine: b.cruiseLine,
        shipName: b.shipName,
        departureDate: b.departureDate,
        returnDate: b.returnDate,
        departurePort: b.departurePort,
      },
      cabin: {
        name: b.cabinName,
        description: b.cabinDescription,
      },
      createdAt: b.createdAt?.toISOString() || '',
    };
  }

  async updateBooking(bookingId: string, data: Partial<InsertBooking>): Promise<Booking> {
    const [updated] = await db
      .update(bookings)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    if (!updated) {
      throw new Error('Booking not found');
    }

    return updated;
  }

  async deleteBooking(bookingId: string): Promise<void> {
    await db
      .delete(bookings)
      .where(eq(bookings.id, bookingId));
  }

  // Data management
  async getCruiseLines(): Promise<CruiseLine[]> {
    return await db.select().from(cruiseLines).orderBy(asc(cruiseLines.name));
  }

  async getDestinations(): Promise<Destination[]> {
    return await db.select().from(destinations).orderBy(asc(destinations.name));
  }

  async getRegions(): Promise<string[]> {
    const regions = await db
      .selectDistinct({ region: cruiseItineraries.region })
      .from(cruiseItineraries)
      .where(eq(cruiseItineraries.isActive, true))
      .orderBy(asc(cruiseItineraries.region));

    return regions.map((r: { region: string }) => r.region);
  }

  // Admin operations
  async createCruiseLine(data: InsertCruiseLine): Promise<CruiseLine> {
    const [cruiseLine] = await db.insert(cruiseLines).values(data).returning();
    return cruiseLine;
  }

  async updateCruiseLine(id: string, data: Partial<InsertCruiseLine>): Promise<CruiseLine> {
    const [cruiseLine] = await db
      .update(cruiseLines)
      .set(data)
      .where(eq(cruiseLines.id, id))
      .returning();
    return cruiseLine;
  }

  async deleteCruiseLine(id: string): Promise<void> {
    await db.delete(cruiseLines).where(eq(cruiseLines.id, id));
  }

  async createShip(data: InsertShip): Promise<Ship> {
    const [ship] = await db.insert(ships).values(data).returning();
    return ship;
  }

  async updateShip(id: string, data: Partial<InsertShip>): Promise<Ship> {
    const [ship] = await db
      .update(ships)
      .set(data)
      .where(eq(ships.id, id))
      .returning();
    return ship;
  }

  async deleteShip(id: string): Promise<void> {
    await db.delete(ships).where(eq(ships.id, id));
  }

  async getShips(): Promise<Ship[]> {
    return await db.select().from(ships).orderBy(asc(ships.name));
  }

  async createDestination(data: InsertDestination): Promise<Destination> {
    const [destination] = await db.insert(destinations).values(data).returning();
    return destination;
  }

  async updateDestination(id: string, data: Partial<InsertDestination>): Promise<Destination> {
    const [destination] = await db
      .update(destinations)
      .set(data)
      .where(eq(destinations.id, id))
      .returning();
    return destination;
  }

  async deleteDestination(id: string): Promise<void> {
    await db.delete(destinations).where(eq(destinations.id, id));
  }

  async createCruiseItinerary(data: InsertCruiseItinerary): Promise<CruiseItinerary> {
    const [itinerary] = await db.insert(cruiseItineraries).values(data).returning();
    return itinerary;
  }

  async updateCruiseItinerary(id: string, data: Partial<InsertCruiseItinerary>): Promise<CruiseItinerary> {
    const [itinerary] = await db
      .update(cruiseItineraries)
      .set(data)
      .where(eq(cruiseItineraries.id, id))
      .returning();
    return itinerary;
  }

  async deleteCruiseItinerary(id: string): Promise<void> {
    await db.delete(cruiseItineraries).where(eq(cruiseItineraries.id, id));
  }

  async getCruiseItineraries(): Promise<CruiseItinerary[]> {
    return await db.select().from(cruiseItineraries).orderBy(asc(cruiseItineraries.name));
  }

  async createCruiseSailing(data: InsertCruiseSailing): Promise<CruiseSailing> {
    const [sailing] = await db.insert(cruiseSailings).values(data).returning();
    return sailing;
  }

  async updateCruiseSailing(id: string, data: Partial<InsertCruiseSailing>): Promise<CruiseSailing> {
    const [sailing] = await db
      .update(cruiseSailings)
      .set(data)
      .where(eq(cruiseSailings.id, id))
      .returning();
    return sailing;
  }

  async deleteCruiseSailing(id: string): Promise<void> {
    await db.delete(cruiseSailings).where(eq(cruiseSailings.id, id));
  }

  async getAllCruiseSailings(): Promise<any[]> {
    return await db
      .select({
        id: cruiseSailings.id,
        itineraryId: cruiseSailings.itineraryId,
        departureDate: cruiseSailings.departureDate,
        returnDate: cruiseSailings.returnDate,
        departurePortId: cruiseSailings.departurePortId,
        basePrice: cruiseSailings.basePrice,
        currency: cruiseSailings.currency,
        availableSlots: cruiseSailings.availableSlots,
        isSpecialOffer: cruiseSailings.isSpecialOffer,
        discountPercentage: cruiseSailings.discountPercentage,
        isVisible: cruiseSailings.isVisible,
        // Itinerary details
        itinerary: {
          name: cruiseItineraries.name,
          duration: cruiseItineraries.duration,
          region: cruiseItineraries.region,
          cruiseType: cruiseItineraries.cruiseType,
          description: cruiseItineraries.description,
          tags: sql<string[]>`COALESCE(${cruiseItineraries.tags}, ARRAY[]::text[])`,
          highlights: sql<string[]>`COALESCE(${cruiseItineraries.highlights}, ARRAY[]::text[])`,
        },
        // Ship details
        ship: {
          name: ships.name,
          capacity: ships.capacity,
        },
        // Cruise line details
        cruiseLine: {
          name: cruiseLines.name,
          code: cruiseLines.code,
        },
        // Departure port
        departurePort: destinations.name,
      })
      .from(cruiseSailings)
      .innerJoin(cruiseItineraries, eq(cruiseSailings.itineraryId, cruiseItineraries.id))
      .innerJoin(ships, eq(cruiseItineraries.shipId, ships.id))
      .innerJoin(cruiseLines, eq(cruiseItineraries.cruiseLineId, cruiseLines.id))
      .innerJoin(destinations, eq(cruiseSailings.departurePortId, destinations.id))
      .orderBy(desc(cruiseSailings.departureDate));
  }

  async importCruiseFromExtractedData(data: any): Promise<{ itineraryId: string; sailingId: string }> {
    // Validate required fields before starting transaction
    if (!data.cruiseName || !data.cruiseLine || !data.shipName) {
      throw new Error('Missing required fields: cruiseName, cruiseLine, or shipName');
    }

    if (!data.region || !data.departurePort) {
      throw new Error('Missing required fields: region or departurePort');
    }

    if (!data.startDate || !data.endDate) {
      throw new Error('Missing required dates: startDate or endDate');
    }

    // Validate dates
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new Error('Invalid date format for startDate or endDate');
    }

    if (endDate <= startDate) {
      throw new Error('End date must be after start date');
    }

    // Validate nights/duration
    const nights = data.nights || Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    if (nights <= 0) {
      throw new Error('Duration (nights) must be greater than 0');
    }

    // Validate price
    const basePrice = parseFloat(data.basePrice);
    if (isNaN(basePrice) || basePrice <= 0) {
      throw new Error('Base price must be a positive number');
    }

    return await db.transaction(async (tx: any) => {
      // 1. Find or create cruise line
      let cruiseLineId: string;
      const existingLines = await tx
        .select()
        .from(cruiseLines)
        .where(eq(cruiseLines.name, data.cruiseLine));

      if (existingLines.length > 0) {
        cruiseLineId = existingLines[0].id;
      } else {
        // Generate unique code
        const baseCode = data.cruiseLine.toUpperCase().replace(/[^A-Z0-9]/g, '_');
        const [newLine] = await tx.insert(cruiseLines).values({
          name: data.cruiseLine,
          code: baseCode,
        }).returning();
        cruiseLineId = newLine.id;
      }

      // 2. Find or create ship
      let shipId: string;
      const existingShips = await tx
        .select()
        .from(ships)
        .where(and(
          eq(ships.cruiseLineId, cruiseLineId),
          eq(ships.name, data.shipName)
        ));

      if (existingShips.length > 0) {
        shipId = existingShips[0].id;
      } else {
        const [newShip] = await tx.insert(ships).values({
          name: data.shipName,
          cruiseLineId,
        }).returning();
        shipId = newShip.id;
      }

      // 3. Find or create destinations for all ports
      const destinationMap: { [key: string]: string } = {};
      const allPorts = [
        data.departurePort,
        data.arrivalPort,
        ...(data.ports || []).map((p: any) => p.portName)
      ].filter((name, index, self) => name && self.indexOf(name) === index);

      for (const portName of allPorts) {
        // Normalize port name for lookup
        const normalizedName = portName.trim();

        // Try to find existing destination by name and region
        const existing = await tx
          .select()
          .from(destinations)
          .where(and(
            eq(destinations.name, normalizedName),
            eq(destinations.region, data.region)
          ));

        if (existing.length > 0) {
          // Reuse existing destination
          destinationMap[portName] = existing[0].id;
        } else {
          // Create new destination with unique code
          const baseCode = normalizedName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
          // Add random suffix to ensure uniqueness
          const uniqueCode = `${baseCode}_${Date.now().toString().slice(-5)}`;

          const [newDest] = await tx.insert(destinations).values({
            name: normalizedName,
            code: uniqueCode,
            region: data.region,
            country: data.region,
          }).returning();
          destinationMap[portName] = newDest.id;
        }
      }

      // 4. Create cruise itinerary
      const [itinerary] = await tx.insert(cruiseItineraries).values({
        name: data.cruiseName,
        shipId,
        cruiseLineId,
        duration: nights,
        region: data.region,
        cruiseType: data.cruiseType || 'Ocean',
        description: data.description || null,
        highlights: data.highlights || [],
        inclusions: data.inclusions || [],
        isActive: false,
      }).returning();

      // 5. Create itinerary ports
      for (const port of data.ports || []) {
        if (destinationMap[port.portName]) {
          await tx.insert(itineraryPorts).values({
            itineraryId: itinerary.id,
            destinationId: destinationMap[port.portName],
            dayNumber: port.day,
            arrivalTime: port.arrival || null,
            departureTime: port.departure || null,
            description: port.description || null,
            touristInfo: port.touristInfo || null,
          });
        }
      }

      // 6. Create sailing
      const availableSlots = data.availableSlots || 100; // Default to 100 if not provided

      const [sailing] = await tx.insert(cruiseSailings).values({
        itineraryId: itinerary.id,
        departureDate: data.startDate,
        returnDate: data.endDate,
        departurePortId: destinationMap[data.departurePort],
        basePrice: basePrice.toFixed(2),
        currency: data.currency || 'USD',
        availableSlots,
      }).returning();

      return {
        itineraryId: itinerary.id,
        sailingId: sailing.id,
      };
    });
  }

  // Blogger operations
  async createBlogger(data: InsertBlogger): Promise<Blogger> {
    const [blogger] = await db.insert(bloggers).values(data).returning();
    return blogger;
  }

  async updateBlogger(id: string, data: Partial<InsertBlogger>): Promise<Blogger> {
    const [blogger] = await db.update(bloggers).set(data).where(eq(bloggers.id, id)).returning();
    return blogger;
  }

  async deleteBlogger(id: string): Promise<void> {
    await db.delete(bloggers).where(eq(bloggers.id, id));
  }

  async getBloggers(): Promise<Blogger[]> {
    return await db.select().from(bloggers).orderBy(desc(bloggers.createdAt));
  }

  async getBloggersByCountry(country: string): Promise<Blogger[]> {
    return await db.select().from(bloggers).where(eq(bloggers.country, country)).orderBy(desc(bloggers.createdAt));
  }

  // Blog operations
  async createBlog(data: InsertBlog): Promise<Blog> {
    const [blog] = await db.insert(blogs).values(data).returning();
    return blog;
  }

  async updateBlog(id: string, data: Partial<InsertBlog>): Promise<Blog> {
    const [blog] = await db.update(blogs).set(data).where(eq(blogs.id, id)).returning();
    return blog;
  }

  async deleteBlog(id: string): Promise<void> {
    await db.delete(blogs).where(eq(blogs.id, id));
  }

  async getBlogs(limit: number = 10): Promise<Blog[]> {
    return await db.select().from(blogs).orderBy(desc(blogs.createdAt)).limit(limit);
  }

  async getBlogsByBlogger(bloggerId: string): Promise<Blog[]> {
    return await db.select().from(blogs).where(eq(blogs.bloggerId, bloggerId)).orderBy(desc(blogs.createdAt));
  }

  // Chat message operations
  async saveChatMessage(data: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db.insert(chatMessages).values(data).returning();
    return message;
  }

  async getUserChatHistory(userId: string, limit: number = 50): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages).where(eq(chatMessages.userId, userId)).orderBy(asc(chatMessages.createdAt)).limit(limit);
  }

  // Chatbot Q&A operations
  async createChatbotQA(data: InsertChatbotQA): Promise<ChatbotQA> {
    const [qa] = await db.insert(chatbotQA).values(data).returning();
    return qa;
  }

  async updateChatbotQA(id: string, data: Partial<InsertChatbotQA>): Promise<ChatbotQA> {
    const [qa] = await db.update(chatbotQA).set({ ...data, updatedAt: new Date() }).where(eq(chatbotQA.id, id)).returning();
    return qa;
  }

  async deleteChatbotQA(id: string): Promise<void> {
    await db.delete(chatbotQA).where(eq(chatbotQA.id, id));
  }

  async getChatbotQA(): Promise<ChatbotQA[]> {
    return await db.select().from(chatbotQA).where(eq(chatbotQA.isActive, true)).orderBy(desc(chatbotQA.priority), desc(chatbotQA.createdAt));
  }

  async searchChatbotQA(query: string): Promise<ChatbotQA[]> {
    const lowerQuery = query.toLowerCase();
    const results = await db.select().from(chatbotQA).where(eq(chatbotQA.isActive, true)).limit(10);
    return results.filter((qa: ChatbotQA) =>
      qa.question.toLowerCase().includes(lowerQuery) ||
      qa.answer.toLowerCase().includes(lowerQuery) ||
      (qa.keywords && qa.keywords.some((kw: string) => kw?.toLowerCase().includes(lowerQuery)))
    );
  }

  // Stripe operations
  async getProduct(productId: string): Promise<any> {
    try {
      const result = await db.execute(sql`SELECT * FROM stripe.products WHERE id = ${productId}`);
      return result.rows[0] || null;
    } catch {
      return null;
    }
  }

  async getPrice(priceId: string): Promise<any> {
    try {
      const result = await db.execute(sql`SELECT * FROM stripe.prices WHERE id = ${priceId}`);
      return result.rows[0] || null;
    } catch {
      return null;
    }
  }

  async updateUserStripeInfo(userId: string, stripeInfo: { stripeCustomerId?: string; stripeSubscriptionId?: string }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...stripeInfo, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // System Settings
  async getSiteSettings(): Promise<SiteSetting[]> {
    return await db.select().from(siteSettings);
  }

  async updateSiteSetting(key: string, value: string): Promise<SiteSetting> {
    const [setting] = await db
      .insert(siteSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value, updatedAt: new Date() },
      })
      .returning();
    return setting;
  }

  async getSiteSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
    return setting?.value;
  }

  // Cruise activity schedule operations
  async createActivitySchedule(data: InsertCruiseActivitySchedule): Promise<CruiseActivitySchedule> {
    const [schedule] = await db.insert(cruiseActivitySchedules).values(data).returning();
    return schedule;
  }

  async getActivitySchedulesByBooking(bookingId: string): Promise<CruiseActivitySchedule[]> {
    const schedules = await db
      .select()
      .from(cruiseActivitySchedules)
      .where(eq(cruiseActivitySchedules.bookingId, bookingId))
      .orderBy(asc(cruiseActivitySchedules.day), asc(cruiseActivitySchedules.time));
    return schedules;
  }

  async updateActivitySchedule(id: string, data: Partial<InsertCruiseActivitySchedule>): Promise<CruiseActivitySchedule> {
    const [schedule] = await db
      .update(cruiseActivitySchedules)
      .set(data)
      .where(eq(cruiseActivitySchedules.id, id))
      .returning();
    return schedule;
  }

  async deleteActivitySchedule(id: string): Promise<void> {
    await db.delete(cruiseActivitySchedules).where(eq(cruiseActivitySchedules.id, id));
  }

  // Ship newspaper operations
  async createShipNewspaper(data: InsertShipNewspaper): Promise<ShipNewspaper> {
    const [newspaper] = await db.insert(shipNewspapers).values(data).returning();
    return newspaper;
  }

  async updateShipNewspaper(id: string, data: Partial<InsertShipNewspaper>): Promise<ShipNewspaper> {
    const [newspaper] = await db.update(shipNewspapers).set(data).where(eq(shipNewspapers.id, id)).returning();
    return newspaper;
  }

  async deleteShipNewspaper(id: string): Promise<void> {
    await db.delete(shipNewspapers).where(eq(shipNewspapers.id, id));
  }

  async getNewspapersBySailing(sailingId: string): Promise<ShipNewspaper[]> {
    return await db.select().from(shipNewspapers).where(eq(shipNewspapers.sailingId, sailingId)).orderBy(asc(shipNewspapers.day));
  }

  async getNewspaperByDay(sailingId: string, day: number): Promise<ShipNewspaper | undefined> {
    const results = await db.select().from(shipNewspapers).where(and(eq(shipNewspapers.sailingId, sailingId), eq(shipNewspapers.day, day))).limit(1);
    return results[0];
  }

  async getItineraryPorts(itineraryId: string): Promise<ItineraryPort[]> {
    return await db
      .select()
      .from(itineraryPorts)
      .where(eq(itineraryPorts.itineraryId, itineraryId))
      .orderBy(asc(itineraryPorts.dayNumber)) as ItineraryPort[];
  }

  async createItineraryPort(data: InsertItineraryPort): Promise<ItineraryPort> {
    const [port] = await db.insert(itineraryPorts).values(data).returning();
    return port;
  }

  async updateItineraryPort(id: string, data: Partial<InsertItineraryPort>): Promise<ItineraryPort> {
    const [port] = await db.update(itineraryPorts).set(data).where(eq(itineraryPorts.id, id)).returning();
    return port;
  }

  async deleteItineraryPort(id: string): Promise<void> {
    await db.delete(itineraryPorts).where(eq(itineraryPorts.id, id));
  }

  async getAllItineraryPorts(): Promise<any[]> {
    return await db
      .select({
        id: itineraryPorts.id,
        itineraryId: itineraryPorts.itineraryId,
        destinationId: itineraryPorts.destinationId,
        dayNumber: itineraryPorts.dayNumber,
        arrivalTime: itineraryPorts.arrivalTime,
        departureTime: itineraryPorts.departureTime,
        isSeaDay: itineraryPorts.isSeaDay,
        activities: itineraryPorts.activities,
        userPhotos: itineraryPorts.userPhotos,
        destination: {
          id: destinations.id,
          name: destinations.name,
          country: destinations.country,
        },
        itinerary: {
          id: cruiseItineraries.id,
          name: cruiseItineraries.name,
        },
      })
      .from(itineraryPorts)
      .innerJoin(destinations, eq(itineraryPorts.destinationId, destinations.id))
      .innerJoin(cruiseItineraries, eq(itineraryPorts.itineraryId, cruiseItineraries.id))
      .orderBy(asc(cruiseItineraries.name), asc(itineraryPorts.dayNumber));
  }
}
const isDummyUrl = process.env.DATABASE_URL?.includes('postgres://user:password');
export const storage = (process.env.DATABASE_URL && !isDummyUrl) ? new DatabaseStorage() : new MemStorage();
