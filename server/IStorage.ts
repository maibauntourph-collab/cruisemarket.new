import {
    User, UpsertUser, CruiseLine, Ship, Destination, CruiseItinerary, CruiseSailing,
    Booking, InsertBooking, Blogger, Blog, ChatMessage, InsertChatMessage,
    InsertCruiseLine, InsertShip, InsertDestination, InsertCruiseItinerary, InsertCruiseSailing,
    InsertBlogger, InsertBlog, ChatbotQA, InsertChatbotQA, CruiseActivitySchedule,
    InsertCruiseActivitySchedule, ShipNewspaper, InsertShipNewspaper, ItineraryPort, InsertItineraryPort,
    SiteSetting
} from "@shared/schema";

export interface SearchCruisesParams {
    query?: string;
    regions?: string[];
    cruiseLines?: string[];
    minPrice?: number;
    maxPrice?: number;
    months?: string[];
    years?: number[];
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

export interface CruiseDetailsResult {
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
        userPhotos: string[];
    }[];
    cabinCategories: any[];
    inclusions: string[];
}

export interface BookingResult {
    id: string;
    userId: string;
    sailingId: string;
    status: string;
    totalPrice: string;
    currency: string;
    bookingDate: Date;
    guests: any[];
    cruiseName: string;
    cruiseLine: string;
    shipName: string;
    departureDate: string;
    returnDate: string;
}

export interface IStorage {
    getUser(id: string): Promise<User | undefined>;
    upsertUser(user: UpsertUser): Promise<User>;
    isUserAdmin(userId: string): Promise<boolean>;
    updateUserPreferences(userId: string, language: string, currency: string): Promise<User>;

    searchCruises(params: SearchCruisesParams): Promise<CruiseSearchResult[]>;
    getFeaturedCruises(): Promise<CruiseSearchResult[]>;
    getCruiseDetails(sailingId: string): Promise<CruiseDetailsResult | undefined>;

    createBooking(booking: InsertBooking): Promise<Booking>;
    getUserBookings(userId: string): Promise<BookingResult[]>;
    getAllBookings(): Promise<BookingResult[]>;
    getBookingById(bookingId: string): Promise<BookingResult | undefined>;
    updateBooking(bookingId: string, data: Partial<InsertBooking>): Promise<Booking>;
    deleteBooking(bookingId: string): Promise<void>;

    getCruiseLines(): Promise<CruiseLine[]>;
    getDestinations(): Promise<Destination[]>;
    getRegions(): Promise<string[]>;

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

    importCruiseFromExtractedData(data: any): Promise<{ itineraryId: string; sailingId: string }>;

    createBlogger(data: InsertBlogger): Promise<Blogger>;
    updateBlogger(id: string, data: Partial<InsertBlogger>): Promise<Blogger>;
    deleteBlogger(id: string): Promise<void>;
    getBloggers(): Promise<Blogger[]>;
    getBloggersByCountry(country: string): Promise<Blogger[]>;

    createBlog(data: InsertBlog): Promise<Blog>;
    updateBlog(id: string, data: Partial<InsertBlog>): Promise<Blog>;
    deleteBlog(id: string): Promise<void>;
    getBlogs(limit?: number): Promise<Blog[]>;
    getBlogsByBlogger(bloggerId: string): Promise<Blog[]>;

    saveChatMessage(data: InsertChatMessage): Promise<ChatMessage>;
    getUserChatHistory(userId: string, limit?: number): Promise<ChatMessage[]>;

    createChatbotQA(data: InsertChatbotQA): Promise<ChatbotQA>;
    updateChatbotQA(id: string, data: Partial<InsertChatbotQA>): Promise<ChatbotQA>;
    deleteChatbotQA(id: string): Promise<void>;
    getChatbotQA(): Promise<ChatbotQA[]>;
    searchChatbotQA(query: string): Promise<ChatbotQA[]>;

    createActivitySchedule(data: InsertCruiseActivitySchedule): Promise<CruiseActivitySchedule>;
    getActivitySchedulesByBooking(bookingId: string): Promise<CruiseActivitySchedule[]>;
    updateActivitySchedule(id: string, data: Partial<InsertCruiseActivitySchedule>): Promise<CruiseActivitySchedule>;
    deleteActivitySchedule(id: string): Promise<void>;

    createShipNewspaper(data: InsertShipNewspaper): Promise<ShipNewspaper>;
    updateShipNewspaper(id: string, data: Partial<InsertShipNewspaper>): Promise<ShipNewspaper>;
    deleteShipNewspaper(id: string): Promise<void>;
    getNewspapersBySailing(sailingId: string): Promise<ShipNewspaper[]>;
    getNewspaperByDay(sailingId: string, day: number): Promise<ShipNewspaper | undefined>;

    getProduct(productId: string): Promise<any>;
    getPrice(priceId: string): Promise<any>;
    updateUserStripeInfo(userId: string, stripeInfo: any): Promise<User>;

    getItineraryPorts(itineraryId: string): Promise<ItineraryPort[]>;
    createItineraryPort(data: InsertItineraryPort): Promise<ItineraryPort>;
    updateItineraryPort(id: string, data: Partial<InsertItineraryPort>): Promise<ItineraryPort>;
    deleteItineraryPort(id: string): Promise<void>;
    getAllItineraryPorts(): Promise<ItineraryPort[]>;

    getSiteSettings(): Promise<SiteSetting[]>;
    updateSiteSetting(key: string, value: string): Promise<SiteSetting>;
    getSiteSetting(key: string): Promise<string | undefined>;
}
