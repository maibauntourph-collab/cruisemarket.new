import { IStorage, SearchCruisesParams, CruiseSearchResult, CruiseDetailsResult, BookingResult } from "./IStorage";
import {
    User, UpsertUser, CruiseLine, Ship, Destination, CruiseItinerary, CruiseSailing,
    Booking, InsertBooking, Blogger, Blog, ChatMessage, InsertChatMessage,
    InsertCruiseLine, InsertShip, InsertDestination, InsertCruiseItinerary, InsertCruiseSailing,
    InsertBlogger, InsertBlog, ChatbotQA, InsertChatbotQA, CruiseActivitySchedule,
    InsertCruiseActivitySchedule, ShipNewspaper, InsertShipNewspaper, ItineraryPort, InsertItineraryPort,
    SiteSetting
} from "@shared/schema";

export class MemStorage implements IStorage {
    private users: Map<string, User> = new Map();
    private cruiseLines: Map<string, CruiseLine> = new Map();
    private ships: Map<string, Ship> = new Map();
    private destinations: Map<string, Destination> = new Map();
    private itineraries: Map<string, CruiseItinerary> = new Map();
    private sailings: Map<string, CruiseSailing> = new Map();
    private bookings: Map<string, Booking> = new Map();
    private bloggers: Map<string, Blogger> = new Map();
    private blogs: Map<string, Blog> = new Map();
    private chatMessages: Map<string, ChatMessage> = new Map();
    private chatbotQAs: Map<string, ChatbotQA> = new Map();
    private itineraryPorts: Map<string, ItineraryPort> = new Map();
    private cruiseActivitySchedules: Map<string, CruiseActivitySchedule> = new Map();
    private shipNewspapers: Map<string, ShipNewspaper> = new Map();

    constructor() {
        this.seedData();
    }

    private seedData() {
        // Basic seed data
        const userId = "user-1";
        this.users.set(userId, { id: userId, role: "user", email: "test@test.com", createdAt: new Date(), updatedAt: new Date(), language: "en", currency: "USD", firstName: "Test", lastName: "User", profileImageUrl: null, stripeCustomerId: null, stripeSubscriptionId: null });

        const lineId = "line-1";
        this.cruiseLines.set(lineId, { id: lineId, name: "Mock Cruise Line", code: "MCL", logo: null, description: "A mock cruise line for testing", createdAt: new Date() });

        const shipId = "ship-1";
        this.ships.set(shipId, { id: shipId, name: "Mock Ship", cruiseLineId: lineId, capacity: 3000, yearBuilt: 2020, description: "A beautiful mock ship", amenities: ["Pool", "Casino"], images: ["https://images.unsplash.com/photo-1548574505-5e239809ee19"], createdAt: new Date() });

        const destId = "dest-1";
        this.destinations.set(destId, { id: destId, name: "Mock Port", code: "MPT", region: "Caribbean", country: "Bahamas", latitude: "25.0", longitude: "-77.3", description: "A sunny mock port", images: [], createdAt: new Date() });

        const itinId = "itin-1";
        this.itineraries.set(itinId, { id: itinId, name: "7 Night Mock Cruise", shipId, cruiseLineId: lineId, duration: 7, region: "Caribbean", cruiseType: "Ocean", description: "Mock itinerary description", tags: ["Family", "Sun"], highlights: ["Beach", "Fun"], inclusions: ["Food", "Drinks"], isActive: false, createdAt: new Date(), images: [] });

        const sailId = "sail-1";
        this.sailings.set(sailId, { id: sailId, itineraryId: itinId, departureDate: "2024-12-01", returnDate: "2024-12-08", departurePortId: destId, basePrice: "999.00", currency: "USD", availableSlots: 100, isSpecialOffer: true, discountPercentage: 10, isPromotion: false, isVisible: true, createdAt: new Date() });

        // Seed Chatbot QAs
        const qaSamples: InsertChatbotQA[] = [
            { question: "크루즈 여행 시 어떤 서류가 필요한가요?", answer: "여권, 예약 확인서, 그리고 도착 국가에 따른 비자가 필요할 수 있습니다.", category: "Cruise", priority: 1, isActive: true, keywords: ["여권", "서류", "비자"] },
            { question: "선내에서 와이파이를 사용할 수 있나요?", answer: "대부분의 선박에서 유료 와이파이 패키지를 제공합니다. 모바일 앱을 통해 신청 가능합니다.", category: "Cruise", priority: 2, isActive: true, keywords: ["와이파이", "인터넷", "연결"] },
            { question: "지중해 크루즈를 가기 가장 좋은 시기는 언제인가요?", answer: "날씨가 온화하고 맑은 5월에서 10월 사이가 가장 좋습니다.", category: "Travel", priority: 1, isActive: true, keywords: ["지중해", "날씨", "시절"] },
            { question: "해외 여행 시 팁은 얼마나 줘야 하나요?", answer: "국가별로 다르지만, 대개 서비스 금액의 10-15% 정도가 적당합니다.", category: "Travel", priority: 2, isActive: true, keywords: ["팁", "매너", "비용"] }
        ];

        qaSamples.forEach(async (qa, index) => {
            const id = `qa-seed-${index}`;
            this.chatbotQAs.set(id, {
                ...qa,
                id,
                isActive: qa.isActive ?? true,
                priority: qa.priority ?? 0,
                keywords: qa.keywords ?? [],
                createdAt: new Date(),
                updatedAt: new Date()
            });
        });
    }

    async getUser(id: string): Promise<User | undefined> { return this.users.get(id); }
    async upsertUser(user: UpsertUser): Promise<User> {
        const id = user.id || `user-${Date.now()}`;
        const newUser = { ...user, id, createdAt: new Date(), updatedAt: new Date() } as User;
        this.users.set(id, newUser);
        return newUser;
    }
    async isUserAdmin(userId: string): Promise<boolean> { return this.users.get(userId)?.role === 'admin'; }
    async updateUserPreferences(userId: string, language: string, currency: string): Promise<User> {
        const user = this.users.get(userId);
        if (!user) throw new Error("User not found");
        user.language = language;
        user.currency = currency;
        return user;
    }

    async searchCruises(params: SearchCruisesParams): Promise<CruiseSearchResult[]> {
        return Array.from(this.sailings.values())
            .filter(s => {
                // Filter out invisible sailings
                if (s.isVisible === false) return false;

                // Filter out inactive (미출시) itineraries - CRITICAL for public search
                const itin = this.itineraries.get(s.itineraryId);
                if (!itin || itin.isActive === false) return false;

                return true;
            })
            .map(s => {
                const itin = this.itineraries.get(s.itineraryId)!;
                const ship = this.ships.get(itin.shipId)!;
                const line = this.cruiseLines.get(itin.cruiseLineId)!;
                const port = this.destinations.get(s.departurePortId)!;
                return {
                    id: s.id, name: itin.name, description: itin.description || "", cruiseLine: line.name, cruiseLineCode: line.code,
                    shipName: ship.name, duration: itin.duration, region: itin.region, cruiseType: itin.cruiseType,
                    departureDate: s.departureDate, returnDate: s.returnDate, departurePort: port.name,
                    basePrice: s.basePrice, currency: s.currency, isSpecialOffer: s.isSpecialOffer || false,
                    discountPercentage: s.discountPercentage || 0, images: itin.images || [], tags: itin.tags || [],
                    highlights: itin.highlights || [], availableSlots: s.availableSlots
                };
            });
    }
    async getFeaturedCruises(): Promise<CruiseSearchResult[]> { return this.searchCruises({}); }
    async getCruiseDetails(sailingId: string): Promise<CruiseDetailsResult | undefined> {
        const sailing = this.sailings.get(sailingId);
        if (!sailing) return undefined;

        const itinerary = this.itineraries.get(sailing.itineraryId);
        if (!itinerary) return undefined;

        const ship = this.ships.get(itinerary.shipId);
        if (!ship) return undefined;

        const line = this.cruiseLines.get(itinerary.cruiseLineId);
        if (!line) return undefined;

        const departurePort = this.destinations.get(sailing.departurePortId);
        if (!departurePort) return undefined;

        const ports = await this.getItineraryPorts(itinerary.id);
        const itineraryDetails = ports.map(p => ({
            day: p.dayNumber,
            destination: this.destinations.get(p.destinationId)?.name || 'Unknown Port',
            arrivalTime: p.arrivalTime || undefined,
            departureTime: p.departureTime || undefined,
            isSeaDay: p.isSeaDay || false,
            activities: p.activities || [],
            userPhotos: p.userPhotos || []
        }));

        return {
            id: sailing.id,
            name: itinerary.name,
            description: itinerary.description || "",
            cruiseLine: line.name,
            cruiseLineCode: line.code,
            shipName: ship.name,
            duration: itinerary.duration,
            region: itinerary.region,
            cruiseType: itinerary.cruiseType,
            departureDate: sailing.departureDate,
            returnDate: sailing.returnDate,
            departurePort: departurePort.name,
            basePrice: sailing.basePrice,
            currency: sailing.currency,
            isSpecialOffer: sailing.isSpecialOffer || false,
            discountPercentage: sailing.discountPercentage || 0,
            images: itinerary.images || [],
            tags: itinerary.tags || [],
            highlights: itinerary.highlights || [],
            availableSlots: sailing.availableSlots,
            shipDetails: {
                capacity: ship.capacity || 0,
                yearBuilt: ship.yearBuilt || 0,
                description: ship.description || "",
                amenities: ship.amenities || [],
                images: ship.images || []
            },
            itinerary: itineraryDetails,
            cabinCategories: [],
            inclusions: itinerary.inclusions || [],
            exclusions: itinerary.exclusions || [],
            guidelines: itinerary.guidelines || []
        };
    }

    async createBooking(booking: InsertBooking): Promise<Booking> { throw new Error("Method not implemented."); }
    async getUserBookings(userId: string): Promise<BookingResult[]> { return []; }
    async getAllBookings(): Promise<BookingResult[]> { return []; }
    async getBookingById(bookingId: string): Promise<BookingResult | undefined> { return undefined; }
    async updateBooking(bookingId: string, data: Partial<InsertBooking>): Promise<Booking> { throw new Error("Method not implemented."); }
    async deleteBooking(bookingId: string): Promise<void> { }

    async getCruiseLines(): Promise<CruiseLine[]> { return Array.from(this.cruiseLines.values()); }
    async getDestinations(): Promise<Destination[]> { return Array.from(this.destinations.values()); }
    async getRegions(): Promise<string[]> { return ["Caribbean"]; }

    async createCruiseLine(data: InsertCruiseLine): Promise<CruiseLine> {
        const id = `line-${Date.now()}-${Math.random()}`;
        const newLine: CruiseLine = { ...data, id, logo: data.logo || null, description: data.description || null, createdAt: new Date() };
        this.cruiseLines.set(id, newLine);
        return newLine;
    }
    async updateCruiseLine(id: string, data: Partial<InsertCruiseLine>): Promise<CruiseLine> {
        const line = this.cruiseLines.get(id);
        if (!line) throw new Error("Cruise line not found");
        const updated = { ...line, ...data };
        this.cruiseLines.set(id, updated);
        return updated;
    }
    async deleteCruiseLine(id: string): Promise<void> { this.cruiseLines.delete(id); }

    async createShip(data: InsertShip): Promise<Ship> {
        const id = `ship-${Date.now()}-${Math.random()}`;
        const newShip: Ship = {
            ...data,
            id,
            description: data.description || null,
            amenities: data.amenities || [],
            images: data.images || [],
            createdAt: new Date(),
            capacity: data.capacity || null,
            yearBuilt: data.yearBuilt || null
        };
        this.ships.set(id, newShip);
        return newShip;
    }
    async updateShip(id: string, data: Partial<InsertShip>): Promise<Ship> {
        const ship = this.ships.get(id);
        if (!ship) throw new Error("Ship not found");
        const updated = { ...ship, ...data };
        this.ships.set(id, updated);
        return updated;
    }
    async deleteShip(id: string): Promise<void> { this.ships.delete(id); }
    async getShips(): Promise<Ship[]> { return Array.from(this.ships.values()); }

    async createDestination(data: InsertDestination): Promise<Destination> {
        const id = `dest-${Date.now()}-${Math.random()}`;
        const newDest: Destination = {
            ...data,
            id,
            description: data.description || null,
            images: data.images || [],
            createdAt: new Date(),
            latitude: data.latitude || null,
            longitude: data.longitude || null
        };
        this.destinations.set(id, newDest);
        return newDest;
    }
    async updateDestination(id: string, data: Partial<InsertDestination>): Promise<Destination> {
        const dest = this.destinations.get(id);
        if (!dest) throw new Error("Destination not found");
        const updated = { ...dest, ...data };
        this.destinations.set(id, updated);
        return updated;
    }
    async deleteDestination(id: string): Promise<void> { this.destinations.delete(id); }

    async createCruiseItinerary(data: InsertCruiseItinerary): Promise<CruiseItinerary> {
        const id = `itin-${Date.now()}-${Math.random()}`;
        const newItin: CruiseItinerary = { ...data, id, description: data.description || null, tags: data.tags || [], highlights: data.highlights || [], inclusions: data.inclusions || [], exclusions: data.exclusions || [], guidelines: data.guidelines || [], images: data.images || [], isActive: data.isActive ?? false, createdAt: new Date() };
        this.itineraries.set(id, newItin);
        return newItin;
    }
    async updateCruiseItinerary(id: string, data: Partial<InsertCruiseItinerary>): Promise<CruiseItinerary> {
        const itinerary = this.itineraries.get(id);
        if (!itinerary) throw new Error("Itinerary not found");
        const updatedItinerary = { ...itinerary, ...data };
        this.itineraries.set(id, updatedItinerary);
        return updatedItinerary;
    }
    async deleteCruiseItinerary(id: string): Promise<void> {
        this.itineraries.delete(id);
        // Cascade delete: remove all itinerary ports for this itinerary
        const portsToDelete = Array.from(this.itineraryPorts.values())
            .filter(p => p.itineraryId === id)
            .map(p => p.id);
        portsToDelete.forEach(portId => this.itineraryPorts.delete(portId));
    }
    async getCruiseItineraries(): Promise<CruiseItinerary[]> { return Array.from(this.itineraries.values()); }

    async createCruiseSailing(data: InsertCruiseSailing): Promise<CruiseSailing> {
        const id = `sail-${Date.now()}-${Math.random()}`;
        const newSailing: CruiseSailing = {
            ...data,
            id,
            currency: data.currency || 'USD',
            isSpecialOffer: data.isSpecialOffer ?? false,
            discountPercentage: data.discountPercentage ?? 0,
            isPromotion: data.isPromotion ?? false,
            isVisible: data.isVisible ?? true,
            createdAt: new Date()
        };
        this.sailings.set(id, newSailing);
        return newSailing;
    }
    async updateCruiseSailing(id: string, data: Partial<InsertCruiseSailing>): Promise<CruiseSailing> {
        const sailing = this.sailings.get(id);
        if (!sailing) throw new Error("Sailing not found");
        const updated = { ...sailing, ...data };
        this.sailings.set(id, updated);
        return updated;
    }
    async deleteCruiseSailing(id: string): Promise<void> { this.sailings.delete(id); }
    async getAllCruiseSailings(): Promise<CruiseSailing[]> { return Array.from(this.sailings.values()); }

    async importCruiseFromExtractedData(data: any): Promise<{ itineraryId: string; sailingId: string }> {
        // Simple implementation for MemStorage without transaction

        // 1. Find or create cruise line
        let cruiseLineId: string;
        const existingLine = Array.from(this.cruiseLines.values()).find(l => l.name === data.cruiseLine);
        if (existingLine) {
            cruiseLineId = existingLine.id;
        } else {
            const newLine = await this.createCruiseLine({
                name: data.cruiseLine,
                code: data.cruiseLine.toUpperCase().replace(/[^A-Z0-9]/g, '_')
            });
            cruiseLineId = newLine.id;
        }

        // 2. Find or create ship
        let shipId: string;
        const existingShip = Array.from(this.ships.values()).find(s => s.name === data.shipName && s.cruiseLineId === cruiseLineId);
        if (existingShip) {
            shipId = existingShip.id;
        } else {
            const newShip = await this.createShip({
                name: data.shipName,
                cruiseLineId,
                capacity: 3000
            });
            shipId = newShip.id;
        }

        // 3. Find or create destinations
        const destinationMap: { [key: string]: string } = {};
        const allPorts = [
            data.departurePort,
            data.arrivalPort,
            ...(data.ports || []).map((p: any) => p.portName)
        ].filter((name, index, self) => name && self.indexOf(name) === index);

        for (const portName of allPorts) {
            const normalizedName = portName.trim();
            const existingDest = Array.from(this.destinations.values()).find(d => d.name === normalizedName);

            if (existingDest) {
                destinationMap[portName] = existingDest.id;
            } else {
                const newDest = await this.createDestination({
                    name: normalizedName,
                    code: normalizedName.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 10),
                    region: data.region,
                    country: data.region, // Use region as fallback for country
                    latitude: null,
                    longitude: null
                });
                destinationMap[portName] = newDest.id;
            }
        }

        // 4. Create cruise itinerary
        const itinerary = await this.createCruiseItinerary({
            name: data.cruiseName,
            shipId,
            cruiseLineId,
            duration: data.nights || 7,
            region: data.region,
            cruiseType: data.cruiseType || 'Ocean',
            description: data.description || '',
            highlights: data.highlights || [],
            inclusions: data.inclusions || [],
            exclusions: data.exclusions || [],
            guidelines: data.guidelines || [],
            isActive: false,
            images: data.images || []
        });

        // 5. Create itinerary ports
        for (const port of data.ports || []) {
            if (destinationMap[port.portName]) {
                await this.createItineraryPort({
                    itineraryId: itinerary.id,
                    destinationId: destinationMap[port.portName],
                    dayNumber: port.day,
                    arrivalTime: port.arrival || null,
                    departureTime: port.departure || null,
                    isSeaDay: false,
                    description: port.description || null,
                    activities: port.activity ? [port.activity] : []
                });
            }
        }

        // 6. Create sailing
        // Since we don't have createCruiseSailing implemented in MemStorage yet via interface, 
        // we'll access the map directly or implement a minimal version inline.
        // Actually, MemStorage has `sailings` map.
        const sailingId = `sail-${Date.now()}-${Math.random()}`;
        const newSailing: CruiseSailing = {
            id: sailingId,
            itineraryId: itinerary.id,
            departureDate: data.startDate,
            returnDate: data.endDate,
            departurePortId: destinationMap[data.departurePort],
            basePrice: (parseFloat(data.basePrice) || 0).toFixed(2),
            currency: data.currency || 'USD',
            availableSlots: data.availableSlots || 100,
            isSpecialOffer: false,
            discountPercentage: 0,
            isPromotion: false,
            isVisible: true,
            createdAt: new Date()
        };
        this.sailings.set(sailingId, newSailing);

        return { itineraryId: itinerary.id, sailingId };
    }

    async createBlogger(data: InsertBlogger): Promise<Blogger> { throw new Error("Method not implemented."); }
    async updateBlogger(id: string, data: Partial<InsertBlogger>): Promise<Blogger> { throw new Error("Method not implemented."); }
    async deleteBlogger(id: string): Promise<void> { }
    async getBloggers(): Promise<Blogger[]> { return []; }
    async getBloggersByCountry(country: string): Promise<Blogger[]> { return []; }

    async createBlog(data: InsertBlog): Promise<Blog> { throw new Error("Method not implemented."); }
    async updateBlog(id: string, data: Partial<InsertBlog>): Promise<Blog> { throw new Error("Method not implemented."); }
    async deleteBlog(id: string): Promise<void> { }
    async getBlogs(limit?: number): Promise<Blog[]> { return []; }
    async getBlogsByBlogger(bloggerId: string): Promise<Blog[]> { return []; }

    async saveChatMessage(data: InsertChatMessage): Promise<ChatMessage> { throw new Error("Method not implemented."); }
    async getUserChatHistory(userId: string, limit?: number): Promise<ChatMessage[]> { return []; }

    async createChatbotQA(data: InsertChatbotQA): Promise<ChatbotQA> {
        const id = `qa-${Date.now()}-${Math.random()}`;
        const newQA: ChatbotQA = {
            ...data,
            id,
            isActive: data.isActive ?? true,
            priority: data.priority ?? 0,
            keywords: data.keywords ?? [],
            createdAt: new Date(),
            updatedAt: new Date()
        };
        this.chatbotQAs.set(id, newQA);
        return newQA;
    }
    async updateChatbotQA(id: string, data: Partial<InsertChatbotQA>): Promise<ChatbotQA> {
        const qa = this.chatbotQAs.get(id);
        if (!qa) throw new Error("QA not found");
        const updated = { ...qa, ...data, updatedAt: new Date() };
        this.chatbotQAs.set(id, updated);
        return updated;
    }
    async deleteChatbotQA(id: string): Promise<void> { this.chatbotQAs.delete(id); }
    async getChatbotQA(): Promise<ChatbotQA[]> { return Array.from(this.chatbotQAs.values()); }
    async searchChatbotQA(query: string): Promise<ChatbotQA[]> {
        const lowQuery = query.toLowerCase();
        return Array.from(this.chatbotQAs.values()).filter(
            qa => qa.question.toLowerCase().includes(lowQuery) || (qa.answer && qa.answer.toLowerCase().includes(lowQuery))
        );
    }

    async createActivitySchedule(data: InsertCruiseActivitySchedule): Promise<CruiseActivitySchedule> { throw new Error("Method not implemented."); }
    async getActivitySchedulesByBooking(bookingId: string): Promise<CruiseActivitySchedule[]> { return []; }
    async updateActivitySchedule(id: string, data: Partial<InsertCruiseActivitySchedule>): Promise<CruiseActivitySchedule> { throw new Error("Method not implemented."); }
    async deleteActivitySchedule(id: string): Promise<void> { }

    async createShipNewspaper(data: InsertShipNewspaper): Promise<ShipNewspaper> { throw new Error("Method not implemented."); }
    async updateShipNewspaper(id: string, data: Partial<InsertShipNewspaper>): Promise<ShipNewspaper> { throw new Error("Method not implemented."); }
    async deleteShipNewspaper(id: string): Promise<void> { }
    async getNewspapersBySailing(sailingId: string): Promise<ShipNewspaper[]> { return []; }
    async getNewspaperByDay(sailingId: string, day: number): Promise<ShipNewspaper | undefined> { return undefined; }

    async getProduct(productId: string): Promise<any> { return null; }
    async getPrice(priceId: string): Promise<any> { return null; }
    async updateUserStripeInfo(userId: string, stripeInfo: any): Promise<User> { throw new Error("Method not implemented."); }

    // Itinerary Ports
    async getItineraryPorts(itineraryId: string): Promise<ItineraryPort[]> {
        return Array.from(this.itineraryPorts.values())
            .filter(p => p.itineraryId === itineraryId)
            .map(p => ({
                ...p,
                destination: this.destinations.get(p.destinationId),
                itinerary: this.itineraries.get(p.itineraryId)
            }))
            .sort((a, b) => a.dayNumber - b.dayNumber) as unknown as ItineraryPort[];
    }

    async createItineraryPort(data: InsertItineraryPort): Promise<ItineraryPort> {
        const id = `port-${Date.now()}-${Math.random()}`;
        const newPort: ItineraryPort = {
            ...data,
            id,
            description: data.description ?? null,
            touristInfo: data.touristInfo ?? null,
            activities: data.activities || null,
            userPhotos: data.userPhotos || null,
            isSeaDay: data.isSeaDay ?? false,
            arrivalTime: data.arrivalTime || null,
            departureTime: data.departureTime || null
        };
        this.itineraryPorts.set(id, newPort);
        return newPort;
    }

    async updateItineraryPort(id: string, data: Partial<InsertItineraryPort>): Promise<ItineraryPort> {
        const existing = this.itineraryPorts.get(id);
        if (!existing) throw new Error("Port not found");
        const updated = { ...existing, ...data };
        this.itineraryPorts.set(id, updated);
        return updated;
    }

    async deleteItineraryPort(id: string): Promise<void> {
        this.itineraryPorts.delete(id);
    }

    async getAllItineraryPorts(): Promise<ItineraryPort[]> {
        return Array.from(this.itineraryPorts.values()).map(p => ({
            ...p,
            destination: this.destinations.get(p.destinationId),
            itinerary: this.itineraries.get(p.itineraryId)
        })) as unknown as ItineraryPort[];
    }

    // System Settings
    private siteSettings: Map<string, SiteSetting> = new Map();

    async getSiteSettings(): Promise<SiteSetting[]> {
        return Array.from(this.siteSettings.values());
    }

    async updateSiteSetting(key: string, value: string): Promise<SiteSetting> {
        const setting: SiteSetting = {
            key,
            value,
            updatedAt: new Date()
        };
        this.siteSettings.set(key, setting);
        return setting;
    }

    async getSiteSetting(key: string): Promise<string | undefined> {
        return this.siteSettings.get(key)?.value;
    }
}
