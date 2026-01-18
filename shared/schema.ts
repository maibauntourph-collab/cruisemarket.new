import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  date,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default('user'), // 'user' or 'admin'
  language: varchar("language").default('en'), // User's preferred language
  currency: varchar("currency").default('USD'), // User's preferred currency
  stripeCustomerId: varchar("stripe_customer_id"), // Stripe customer ID
  stripeSubscriptionId: varchar("stripe_subscription_id"), // Stripe subscription ID
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Cruise Lines
export const cruiseLines = pgTable("cruise_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  code: varchar("code").notNull().unique(),
  logo: varchar("logo"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Ships
export const ships = pgTable("ships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  cruiseLineId: varchar("cruise_line_id").notNull().references(() => cruiseLines.id),
  capacity: integer("capacity"),
  yearBuilt: integer("year_built"),
  description: text("description"),
  images: text("images").array(),
  amenities: text("amenities").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Destinations
export const destinations = pgTable("destinations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  code: varchar("code").notNull().unique(),
  region: varchar("region").notNull(),
  country: varchar("country").notNull(),
  description: text("description"),
  images: text("images").array(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Cruise Itineraries
export const cruiseItineraries = pgTable("cruise_itineraries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  shipId: varchar("ship_id").notNull().references(() => ships.id),
  cruiseLineId: varchar("cruise_line_id").notNull().references(() => cruiseLines.id),
  duration: integer("duration").notNull(), // in nights
  region: varchar("region").notNull(),
  cruiseType: varchar("cruise_type").notNull(), // Ocean, River
  description: text("description"),
  highlights: text("highlights").array(),
  inclusions: text("inclusions").array(),
  exclusions: text("exclusions").array(),
  guidelines: text("guidelines").array(),
  tags: text("tags").array(),
  images: text("images").array(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Itinerary Ports
export const itineraryPorts = pgTable("itinerary_ports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itineraryId: varchar("itinerary_id").notNull().references(() => cruiseItineraries.id),
  destinationId: varchar("destination_id").notNull().references(() => destinations.id),
  dayNumber: integer("day_number").notNull(),
  arrivalTime: varchar("arrival_time"),
  departureTime: varchar("departure_time"),
  isSeaDay: boolean("is_sea_day").default(false),
  activities: text("activities").array(),
  description: text("description"), // Detailed itinerary description
  touristInfo: text("tourist_info"), // Tourist information or sightseeing spots
  userPhotos: text("user_photos").array(), // AI-generated port photos
});

// Cruise Sailings
export const cruiseSailings = pgTable("cruise_sailings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itineraryId: varchar("itinerary_id").notNull().references(() => cruiseItineraries.id),
  departureDate: date("departure_date").notNull(),
  returnDate: date("return_date").notNull(),
  departurePortId: varchar("departure_port_id").notNull().references(() => destinations.id),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency").notNull().default('USD'),
  availableSlots: integer("available_slots").notNull(),
  isSpecialOffer: boolean("is_special_offer").default(false),
  discountPercentage: integer("discount_percentage").default(0),
  isPromotion: boolean("is_promotion").default(false),
  isVisible: boolean("is_visible").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Cabin Categories
export const cabinCategories = pgTable("cabin_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shipId: varchar("ship_id").notNull().references(() => ships.id),
  name: varchar("name").notNull(),
  code: varchar("code").notNull(),
  description: text("description"),
  maxOccupancy: integer("max_occupancy").notNull(),
  amenities: text("amenities").array(),
  images: text("images").array(),
  deckLocation: varchar("deck_location"),
  sizeSqm: integer("size_sqm"),
});

// Sailing Cabin Prices
export const sailingCabinPrices = pgTable("sailing_cabin_prices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sailingId: varchar("sailing_id").notNull().references(() => cruiseSailings.id),
  cabinCategoryId: varchar("cabin_category_id").notNull().references(() => cabinCategories.id),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  availableCabins: integer("available_cabins").notNull(),
});

// Bookings
export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  sailingId: varchar("sailing_id").notNull().references(() => cruiseSailings.id),
  cabinCategoryId: varchar("cabin_category_id").notNull().references(() => cabinCategories.id),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency").notNull().default('USD'),
  adults: integer("adults").notNull(),
  children: integer("children").default(0),
  infants: integer("infants").default(0),
  status: varchar("status").notNull().default('pending'), // pending, confirmed, cancelled
  bookingReference: varchar("booking_reference").notNull().unique(),
  passengerDetails: jsonb("passenger_details"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Cruise Activity Schedule (for daily activities during the cruise)
export const cruiseActivitySchedules = pgTable("cruise_activity_schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id),
  day: integer("day").notNull(), // 1 ~ duration
  time: varchar("time").notNull(), // Format: "HH:MM"
  type: varchar("type").notNull(), // "lunch", "dinner", "breakfast", "activity", "show", "meeting", "shorex"
  title: varchar("title").notNull(),
  description: text("description"),
  venue: varchar("venue"),
  dressCode: varchar("dress_code"), // "casual", "smart_casual", "formal", "elegant", "etc"
  notes: text("notes"), // Additional AI-generated tips
  createdAt: timestamp("created_at").defaultNow(),
});

// Ship Newspapers/Brochures (daily ship news and schedules)
export const shipNewspapers = pgTable("ship_newspapers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sailingId: varchar("sailing_id").notNull().references(() => cruiseSailings.id),
  day: integer("day").notNull(), // 1 ~ duration
  title: varchar("title").notNull(), // e.g., "Daily Newsletter Day 3"
  date: date("date"),
  content: text("content"), // HTML or markdown content
  images: text("images").array(), // URLs to newspaper images
  schedule: jsonb("schedule"), // Daily schedule as JSON array
  highlights: text("highlights").array(), // Key events/highlights for the day
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const cruiseLinesRelations = relations(cruiseLines, ({ many }) => ({
  ships: many(ships),
  itineraries: many(cruiseItineraries),
}));

export const shipsRelations = relations(ships, ({ one, many }) => ({
  cruiseLine: one(cruiseLines, {
    fields: [ships.cruiseLineId],
    references: [cruiseLines.id],
  }),
  itineraries: many(cruiseItineraries),
  cabinCategories: many(cabinCategories),
}));

export const cruiseItinerariesRelations = relations(cruiseItineraries, ({ one, many }) => ({
  ship: one(ships, {
    fields: [cruiseItineraries.shipId],
    references: [ships.id],
  }),
  cruiseLine: one(cruiseLines, {
    fields: [cruiseItineraries.cruiseLineId],
    references: [cruiseLines.id],
  }),
  ports: many(itineraryPorts),
  sailings: many(cruiseSailings),
}));

export const destinationsRelations = relations(destinations, ({ many }) => ({
  itineraryPorts: many(itineraryPorts),
  departingSailings: many(cruiseSailings),
}));

export const itineraryPortsRelations = relations(itineraryPorts, ({ one }) => ({
  itinerary: one(cruiseItineraries, {
    fields: [itineraryPorts.itineraryId],
    references: [cruiseItineraries.id],
  }),
  destination: one(destinations, {
    fields: [itineraryPorts.destinationId],
    references: [destinations.id],
  }),
}));

export const cruiseSailingsRelations = relations(cruiseSailings, ({ one, many }) => ({
  itinerary: one(cruiseItineraries, {
    fields: [cruiseSailings.itineraryId],
    references: [cruiseItineraries.id],
  }),
  departurePort: one(destinations, {
    fields: [cruiseSailings.departurePortId],
    references: [destinations.id],
  }),
  cabinPrices: many(sailingCabinPrices),
  bookings: many(bookings),
}));

export const cabinCategoriesRelations = relations(cabinCategories, ({ one, many }) => ({
  ship: one(ships, {
    fields: [cabinCategories.shipId],
    references: [ships.id],
  }),
  sailingPrices: many(sailingCabinPrices),
  bookings: many(bookings),
}));

export const sailingCabinPricesRelations = relations(sailingCabinPrices, ({ one }) => ({
  sailing: one(cruiseSailings, {
    fields: [sailingCabinPrices.sailingId],
    references: [cruiseSailings.id],
  }),
  cabinCategory: one(cabinCategories, {
    fields: [sailingCabinPrices.cabinCategoryId],
    references: [cabinCategories.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  sailing: one(cruiseSailings, {
    fields: [bookings.sailingId],
    references: [cruiseSailings.id],
  }),
  cabinCategory: one(cabinCategories, {
    fields: [bookings.cabinCategoryId],
    references: [cabinCategories.id],
  }),
  activitySchedules: many(cruiseActivitySchedules),
}));

export const cruiseActivitySchedulesRelations = relations(cruiseActivitySchedules, ({ one }) => ({
  booking: one(bookings, {
    fields: [cruiseActivitySchedules.bookingId],
    references: [bookings.id],
  }),
}));

export const shipNewspapersRelations = relations(shipNewspapers, ({ one }) => ({
  sailing: one(cruiseSailings, {
    fields: [shipNewspapers.sailingId],
    references: [cruiseSailings.id],
  }),
}));

// Insert Schemas
export const insertCruiseLineSchema = createInsertSchema(cruiseLines).omit({
  id: true,
  createdAt: true,
});

export const insertShipSchema = createInsertSchema(ships).omit({
  id: true,
  createdAt: true,
});

export const insertDestinationSchema = createInsertSchema(destinations).omit({
  id: true,
  createdAt: true,
});

export const insertCruiseItinerarySchema = createInsertSchema(cruiseItineraries).omit({
  id: true,
  createdAt: true,
});

export const insertCruiseSailingSchema = createInsertSchema(cruiseSailings).omit({
  id: true,
  createdAt: true,
});

export const insertItineraryPortSchema = createInsertSchema(itineraryPorts).omit({
  id: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  bookingReference: true,
});

// Bloggers (Power bloggers by country)
export const bloggers = pgTable("bloggers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  country: varchar("country").notNull(),
  bio: text("bio"),
  profileImage: varchar("profile_image"),
  socialLinks: jsonb("social_links"), // { instagram, youtube, tiktok, blog, etc }
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Blogger Blogs
export const blogs = pgTable("blogs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bloggerId: varchar("blogger_id").notNull().references(() => bloggers.id),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  images: text("images").array(),
  relatedCruises: text("related_cruises").array(), // Array of cruise itinerary IDs
  isPublished: boolean("is_published").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat Messages (for AI chatbot)
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: varchar("role").notNull(), // 'user' or 'assistant'
  content: text("content").notNull(),
  category: varchar("category"), // 'booking', 'schedule', 'amenities', 'pricing', 'general', 'policies'
  question: text("question"), // Related Q&A question matched from knowledge base
  cruiseContext: jsonb("cruise_context"), // Context about cruise questions
  createdAt: timestamp("created_at").defaultNow(),
});

// Chatbot Q&A Knowledge Base (for admin)
export const chatbotQA = pgTable("chatbot_qa", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: varchar("category").notNull(), // 'booking', 'schedule', 'amenities', 'general', etc
  priority: integer("priority").default(0), // Higher priority = shown first
  isActive: boolean("is_active").default(true),
  keywords: text("keywords").array(), // For search matching
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Site Settings (for admin configuration)
export const siteSettings = pgTable("site_settings", {
  key: varchar("key").primaryKey(), // e.g. "hero_background_image"
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertBloggerSchema = createInsertSchema(bloggers).omit({
  id: true,
  createdAt: true,
});

export const insertBlogSchema = createInsertSchema(blogs).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertChatbotQASchema = createInsertSchema(chatbotQA).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCruiseActivityScheduleSchema = createInsertSchema(cruiseActivitySchedules).omit({
  id: true,
  createdAt: true,
});

export const insertShipNewspaperSchema = createInsertSchema(shipNewspapers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSiteSettingSchema = createInsertSchema(siteSettings);

// Type exports
export type UpsertUser = typeof users.$inferSelect;
export type User = typeof users.$inferSelect;
export type CruiseLine = typeof cruiseLines.$inferSelect;
export type Ship = typeof ships.$inferSelect;
export type Destination = typeof destinations.$inferSelect;
export type CruiseItinerary = typeof cruiseItineraries.$inferSelect;
export type CruiseSailing = typeof cruiseSailings.$inferSelect;
export type CabinCategory = typeof cabinCategories.$inferSelect;
export type SailingCabinPrice = typeof sailingCabinPrices.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Blogger = typeof bloggers.$inferSelect;
export type Blog = typeof blogs.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertCruiseLine = z.infer<typeof insertCruiseLineSchema>;
export type InsertShip = z.infer<typeof insertShipSchema>;
export type InsertDestination = z.infer<typeof insertDestinationSchema>;
export type InsertCruiseItinerary = z.infer<typeof insertCruiseItinerarySchema>;
export type InsertCruiseSailing = z.infer<typeof insertCruiseSailingSchema>;
export type InsertItineraryPort = z.infer<typeof insertItineraryPortSchema>;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertBlogger = z.infer<typeof insertBloggerSchema>;
export type InsertBlog = z.infer<typeof insertBlogSchema>;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatbotQA = typeof chatbotQA.$inferSelect;
export type InsertChatbotQA = z.infer<typeof insertChatbotQASchema>;
export type ItineraryPort = typeof itineraryPorts.$inferSelect;
export type CruiseActivitySchedule = typeof cruiseActivitySchedules.$inferSelect;
export type InsertCruiseActivitySchedule = z.infer<typeof insertCruiseActivityScheduleSchema>;
export type ShipNewspaper = typeof shipNewspapers.$inferSelect;
export type InsertShipNewspaper = z.infer<typeof insertShipNewspaperSchema>;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type InsertSiteSetting = z.infer<typeof insertSiteSettingSchema>;
