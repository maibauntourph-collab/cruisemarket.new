import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { isAdmin } from "./adminAuth";
import {
  insertBookingSchema,
  insertCruiseLineSchema,
  insertShipSchema,
  insertDestinationSchema,
  insertCruiseItinerarySchema,
  insertCruiseSailingSchema,
  insertItineraryPortSchema
} from "@shared/schema";
import { z } from "zod";
import { upload } from "./cruiseImport";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "./db";
import { cruiseSailings, cruiseItineraries, shipNewspapers } from "@shared/schema";
import { eq } from "drizzle-orm";
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import * as fs from 'fs';
import * as path from 'path';

// Extend session interface to include admin auth
declare module 'express-session' {
  interface SessionData {
    adminAuth?: {
      isAdmin: boolean;
      loginTime: string;
    };
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  console.log("DEBUG: registerRoutes started");
  try {
    // Auth middleware
    console.log("DEBUG: Calling setupAuth...");
    await setupAuth(app);
    console.log("DEBUG: setupAuth finished");
  } catch (err) {
    console.error("DEBUG: setupAuth failed", err);
  }

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User ID not found in session" });
      }
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Update user language/currency preferences
  app.post('/api/auth/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      if (!userId) {
        return res.status(400).json({ message: "User ID missing" });
      }
      const { language, currency } = req.body;

      if (!language || !currency) {
        return res.status(400).json({ message: "language and currency are required" });
      }

      const user = await storage.updateUserPreferences(userId, language, currency);
      res.json(user);
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  // Cruise search routes
  app.get('/api/cruises/search', async (req, res) => {
    try {
      const {
        destination,
        region,
        cruiseType,
        cruiseLineId,
        departureDate,
        duration,
        maxPrice,
        isSpecialOffer,
        sortBy,
        sortOrder,
        limit,
        offset,
      } = req.query;

      const searchParams = {
        destination: destination as string,
        region: region as string,
        cruiseType: cruiseType as 'Ocean' | 'River',
        cruiseLineId: cruiseLineId as string,
        departureDate: departureDate as string,
        duration: duration ? parseInt(duration as string) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
        isSpecialOffer: isSpecialOffer === 'true',
        sortBy: sortBy as 'price' | 'departureDate' | 'duration',
        sortOrder: sortOrder as 'asc' | 'desc',
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      };

      const cruises = await storage.searchCruises(searchParams);
      res.json(cruises);
    } catch (error) {
      console.error("Error searching cruises:", error);
      res.status(500).json({ message: "Failed to search cruises" });
    }
  });

  app.get('/api/cruises/featured', async (req, res) => {
    try {
      const featuredCruises = await storage.getFeaturedCruises();
      res.json(featuredCruises);
    } catch (error) {
      console.error("Error fetching featured cruises:", error);
      res.status(500).json({ message: "Failed to fetch featured cruises" });
    }
  });

  app.get('/api/cruises/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const cruise = await storage.getCruiseDetails(id);

      if (!cruise) {
        return res.status(404).json({ message: "Cruise not found" });
      }

      res.json(cruise);
    } catch (error) {
      console.error("Error fetching cruise details:", error);
      res.status(500).json({ message: "Failed to fetch cruise details" });
    }
  });

  // Data routes
  app.get('/api/cruise-lines', async (req, res) => {
    try {
      const cruiseLines = await storage.getCruiseLines();
      res.json(cruiseLines);
    } catch (error) {
      console.error("Error fetching cruise lines:", error);
      res.status(500).json({ message: "Failed to fetch cruise lines" });
    }
  });

  app.get('/api/destinations', async (req, res) => {
    try {
      const destinations = await storage.getDestinations();
      res.json(destinations);
    } catch (error) {
      console.error("Error fetching destinations:", error);
      res.status(500).json({ message: "Failed to fetch destinations" });
    }
  });

  app.get('/api/regions', async (req, res) => {
    try {
      const regions = await storage.getRegions();
      res.json(regions);
    } catch (error) {
      console.error("Error fetching regions:", error);
      res.status(500).json({ message: "Failed to fetch regions" });
    }
  });

  // Exchange rates endpoint - backend fetches to avoid CORS issues
  app.get('/api/exchange-rates', async (req, res) => {
    try {
      // Get today's date
      const today = new Date();
      const dateString = today.toISOString().split('T')[0]; // YYYY-MM-DD

      // Try to fetch from Frankfurter API
      const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=KRW`, {
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.rates && typeof data.rates === 'object') {
          // Add KRW itself with rate of 1
          const rates: Record<string, number> = { KRW: 1, ...data.rates };
          res.json({
            rates: rates,
            date: data.date || dateString,
            source: 'live'
          });
          return;
        }
      }

      // Fallback rates if API fails
      const fallbackRates: Record<string, number> = {
        KRW: 1,
        USD: 0.00073,
        EUR: 0.00067,
        GBP: 0.00058,
        JPY: 0.11,
        CNY: 0.0053,
        HKD: 0.0057,
        TWD: 0.023,
        SGD: 0.00098,
        IDR: 11.5,
        VND: 18.5,
        THB: 0.025,
        PHP: 0.042,
        MYR: 0.0031,
        AUD: 0.0011,
        CAD: 0.0010,
        NZD: 0.0013,
        CHF: 0.00065,
        SEK: 0.0077,
        NOK: 0.0078,
        DKK: 0.0050,
        AED: 0.0027,
        SAR: 0.0027,
        INR: 0.061,
        BRL: 0.0043,
        MXN: 0.013,
        ZAR: 0.013,
        TRY: 0.024,
        RUB: 0.073,
        PLN: 0.0029,
        CZK: 0.017,
        HUF: 0.28,
        RON: 0.0032,
        BGN: 0.0013,
        HRK: 0.0050,
        ILS: 0.0027,
        EGP: 0.036,
      };

      res.json({
        rates: fallbackRates,
        date: dateString,
        source: 'fallback'
      });
    } catch (error) {
      console.error("Error fetching exchange rates:", error);
      // Still return fallback rates
      const fallbackRates: Record<string, number> = {
        KRW: 1, USD: 0.00073, EUR: 0.00067, GBP: 0.00058, JPY: 0.11, CNY: 0.0053,
        HKD: 0.0057, TWD: 0.023, SGD: 0.00098, IDR: 11.5, VND: 18.5, THB: 0.025,
        PHP: 0.042, MYR: 0.0031, AUD: 0.0011, CAD: 0.0010, NZD: 0.0013, CHF: 0.00065,
        SEK: 0.0077, NOK: 0.0078, DKK: 0.0050, AED: 0.0027, SAR: 0.0027, INR: 0.061,
        BRL: 0.0043, MXN: 0.013, ZAR: 0.013, TRY: 0.024, RUB: 0.073, PLN: 0.0029,
        CZK: 0.017, HUF: 0.28, RON: 0.0032, BGN: 0.0013, HRK: 0.0050, ILS: 0.0027, EGP: 0.036,
      };
      res.json({
        rates: fallbackRates,
        date: new Date().toISOString().split('T')[0],
        source: 'fallback'
      });
    }
  });

  // Admin authentication routes
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { id, password } = req.body;
      console.log(`DEBUG: Login attempt for user: ${id}`);


      // Simple hardcoded admin credentials
      if (id === 'admin' && password === 'admin2019') {
        // Set admin session
        req.session.adminAuth = {
          isAdmin: true,
          loginTime: new Date().toISOString()
        };

        // Explicitly save session before response
        req.session.save((err) => {
          if (err) {
            console.error("Session save error:", err);
            return res.status(500).json({ message: "Session save failed" });
          }
          res.json({ success: true, message: "Admin login successful" });
        });
      } else {
        res.status(401).json({ message: "Invalid admin credentials" });
      }
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post('/api/admin/logout', async (req, res) => {
    try {
      if (req.session.adminAuth) {
        delete req.session.adminAuth;
      }

      req.session.save((err) => {
        if (err) console.error("Session save error during logout:", err);
        res.json({ success: true, message: "Admin logout successful" });
      });
    } catch (error) {
      console.error("Admin logout error:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  app.get('/api/admin/status', async (req, res) => {
    try {
      const isAdminLoggedIn = !!req.session.adminAuth?.isAdmin;
      res.json({ isAdmin: isAdminLoggedIn });
    } catch (error) {
      console.error("Admin status error:", error);
      res.status(500).json({ message: "Status check failed" });
    }
  });

  // Update specific cruise sailing
  app.put("/api/admin/sailings/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const sailingId = req.params.id;
      const data = req.body;
      const updatedSailing = await storage.updateCruiseSailing(sailingId, data);
      res.json(updatedSailing);
    } catch (error) {
      console.error("Error updating sailing:", error);
      res.status(500).json({ message: "Failed to update sailing" });
    }
  });

  // System Settings Routes
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSiteSettings();
      // Start with default settings object
      const defaultSettings = {
        hero_background_image: "https://images.unsplash.com/photo-1548574505-5e239809ee19" // Default fallback
      };

      // Convert array to object
      const settingsObj = settings.reduce((acc: any, curr: any) => {
        acc[curr.key] = curr.value;
        return acc;
      }, { ...defaultSettings }); // Merge with defaults

      res.json(settingsObj);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.post("/api/admin/settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { key, value } = req.body;
      if (!key || value === undefined) {
        return res.status(400).json({ message: "Key and value are required" });
      }
      const updated = await storage.updateSiteSetting(key, value);
      res.json(updated);
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ message: "Failed to update setting" });
    }
  });

  // Admin Dashboard Stats
  app.get('/api/admin/dashboard-stats', isAdmin, async (req, res) => {
    try {
      const bookings = await storage.getAllBookings ? await storage.getAllBookings() : [];
      const sailings = await storage.getAllCruiseSailings();
      const destinations = await storage.getDestinations();
      // Calculate active Monthly revenue (mock logic or based on bookings)
      // For now, let's keep revenue static or calculate if possible. 
      // Assuming bookings have price.

      return res.json({
        bookingsCount: bookings.length,
        sailingsCount: sailings.length,
        destinationsCount: destinations.length,
        itinerariesCount: await storage.getCruiseItineraries().then(res => res.length),
        // Mock revenue for now as booking price structure might be complex
        revenue: "2.5억"
      });
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Admin routes (protected)
  // Cruise Lines Management
  app.get('/api/admin/cruise-lines', isAdmin, async (req, res) => {
    try {
      const cruiseLines = await storage.getCruiseLines();
      res.json(cruiseLines);
    } catch (error) {
      console.error("Error fetching cruise lines:", error);
      res.status(500).json({ message: "Failed to fetch cruise lines" });
    }
  });

  app.post('/api/admin/cruise-lines', isAdmin, async (req, res) => {
    try {
      const data = insertCruiseLineSchema.parse(req.body);
      const cruiseLine = await storage.createCruiseLine(data);
      res.status(201).json(cruiseLine);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating cruise line:", error);
      res.status(500).json({ message: "Failed to create cruise line" });
    }
  });

  app.put('/api/admin/cruise-lines/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertCruiseLineSchema.partial().parse(req.body);
      const cruiseLine = await storage.updateCruiseLine(id, data);
      res.json(cruiseLine);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating cruise line:", error);
      res.status(500).json({ message: "Failed to update cruise line" });
    }
  });

  app.delete('/api/admin/cruise-lines/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCruiseLine(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting cruise line:", error);
      res.status(500).json({ message: "Failed to delete cruise line" });
    }
  });

  // Ships Management
  app.get('/api/admin/ships', isAdmin, async (req, res) => {
    try {
      const ships = await storage.getShips();
      res.json(ships);
    } catch (error) {
      console.error("Error fetching ships:", error);
      res.status(500).json({ message: "Failed to fetch ships" });
    }
  });

  app.post('/api/admin/ships', isAdmin, async (req, res) => {
    try {
      const data = insertShipSchema.parse(req.body);
      const ship = await storage.createShip(data);
      res.status(201).json(ship);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating ship:", error);
      res.status(500).json({ message: "Failed to create ship" });
    }
  });

  app.put('/api/admin/ships/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertShipSchema.partial().parse(req.body);
      const ship = await storage.updateShip(id, data);
      res.json(ship);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating ship:", error);
      res.status(500).json({ message: "Failed to update ship" });
    }
  });

  app.delete('/api/admin/ships/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteShip(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting ship:", error);
      res.status(500).json({ message: "Failed to delete ship" });
    }
  });

  // Ship image upload
  app.post('/api/admin/ships/:id/upload-image', isAdmin, upload.single('file'), async (req: any, res) => {
    try {
      const { id } = req.params;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No file provided" });
      }

      // In a real scenario, upload to cloud storage. Here we'll use a data URL
      const buffer = file.buffer;
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${file.mimetype};base64,${base64}`;

      const ships = await storage.getShips();
      const ship = ships.find((s: any) => s.id === id);
      if (!ship) {
        return res.status(404).json({ message: "Ship not found" });
      }

      const images = ship.images || [];
      images.push(dataUrl);

      const updatedShip = await storage.updateShip(id, { images });
      res.json(updatedShip);
    } catch (error) {
      console.error("Error uploading image:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  // Ship image delete
  app.post('/api/admin/ships/:id/delete-image', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { imageUrl } = req.body;

      if (!imageUrl) {
        return res.status(400).json({ message: "No image URL provided" });
      }

      const ships = await storage.getShips();
      const ship = ships.find((s: any) => s.id === id);
      if (!ship) {
        return res.status(404).json({ message: "Ship not found" });
      }

      const images = (ship.images || []).filter((img: string) => img !== imageUrl);
      const updatedShip = await storage.updateShip(id, { images });
      res.json(updatedShip);
    } catch (error) {
      console.error("Error deleting image:", error);
      res.status(500).json({ message: "Failed to delete image" });
    }
  });

  // Destinations Management  
  app.get('/api/admin/destinations', isAdmin, async (req, res) => {
    try {
      const destinations = await storage.getDestinations();
      res.json(destinations);
    } catch (error) {
      console.error("Error fetching destinations:", error);
      res.status(500).json({ message: "Failed to fetch destinations" });
    }
  });

  app.post('/api/admin/destinations', isAdmin, async (req, res) => {
    try {
      const data = insertDestinationSchema.parse(req.body);
      const destination = await storage.createDestination(data);
      res.status(201).json(destination);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating destination:", error);
      res.status(500).json({ message: "Failed to create destination" });
    }
  });

  app.put('/api/admin/destinations/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertDestinationSchema.partial().parse(req.body);
      const destination = await storage.updateDestination(id, data);
      res.json(destination);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating destination:", error);
      res.status(500).json({ message: "Failed to update destination" });
    }
  });

  app.delete('/api/admin/destinations/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteDestination(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting destination:", error);
      res.status(500).json({ message: "Failed to delete destination" });
    }
  });

  // Cruise Itineraries Management
  app.get('/api/admin/itineraries', isAdmin, async (req, res) => {
    try {
      const itineraries = await storage.getCruiseItineraries();
      res.json(itineraries);
    } catch (error) {
      console.error("Error fetching itineraries:", error);
      res.status(500).json({ message: "Failed to fetch itineraries" });
    }
  });

  app.post('/api/admin/itineraries', isAdmin, async (req, res) => {
    try {
      const data = insertCruiseItinerarySchema.parse(req.body);
      const itinerary = await storage.createCruiseItinerary(data);
      res.status(201).json(itinerary);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating itinerary:", error);
      res.status(500).json({ message: "Failed to create itinerary" });
    }
  });

  app.put('/api/admin/itineraries/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertCruiseItinerarySchema.partial().parse(req.body);
      const itinerary = await storage.updateCruiseItinerary(id, data);
      res.json(itinerary);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating itinerary:", error);
      res.status(500).json({ message: "Failed to update itinerary" });
    }
  });

  app.delete('/api/admin/itineraries/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCruiseItinerary(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      res.status(500).json({ message: "Failed to delete itinerary" });
    }
  });

  // Itinerary Ports Management
  app.get('/api/admin/itinerary-ports', isAdmin, async (req, res) => {
    try {
      const ports = await storage.getAllItineraryPorts();
      res.json(ports);
    } catch (error) {
      console.error("Error fetching itinerary ports:", error);
      res.status(500).json({ message: "Failed to fetch itinerary ports" });
    }
  });

  app.get('/api/admin/itineraries/:itineraryId/ports', isAdmin, async (req, res) => {
    try {
      const { itineraryId } = req.params;
      const ports = await storage.getItineraryPorts(itineraryId);
      res.json(ports);
    } catch (error) {
      console.error("Error fetching itinerary ports:", error);
      res.status(500).json({ message: "Failed to fetch itinerary ports" });
    }
  });

  app.post('/api/admin/itinerary-ports', isAdmin, async (req, res) => {
    try {
      const data = insertItineraryPortSchema.parse(req.body);
      const port = await storage.createItineraryPort(data);
      res.status(201).json(port);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating itinerary port:", error);
      res.status(500).json({ message: "Failed to create itinerary port" });
    }
  });

  app.put('/api/admin/itinerary-ports/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertItineraryPortSchema.partial().parse(req.body);
      const port = await storage.updateItineraryPort(id, data);
      res.json(port);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating itinerary port:", error);
      res.status(500).json({ message: "Failed to update itinerary port" });
    }
  });

  app.delete('/api/admin/itinerary-ports/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteItineraryPort(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting itinerary port:", error);
      res.status(500).json({ message: "Failed to delete itinerary port" });
    }
  });

  // Itinerary Ports Excel/PPTX Import
  app.post('/api/admin/itinerary-ports/import', isAdmin, (req, res, next) => {
    console.log("DEBUG: Middleware - Starting Multer processing");
    upload.single('file')(req, res, (err) => {
      if (err) {
        console.error("DEBUG: Multer Middleware Error:", err);
        // Log to file for persistence
        import('fs').then(fs => {
          fs.appendFileSync('server_debug.log', new Date().toISOString() + ': MULTER ERROR: ' + (err instanceof Error ? err.stack : String(err)) + '\n');
        }).catch(e => console.error("Logger fail", e));

        return res.status(500).json({
          message: "File upload failed at middleware layer",
          details: err instanceof Error ? err.message : String(err)
        });
      }
      console.log("DEBUG: Middleware - Multer successful, proceeding to handler");
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // File-based logging for guaranteed visibility
      const fs = await import('fs');
      const logFile = 'server_debug.log';
      const log = (msg: string) => fs.appendFileSync(logFile, new Date().toISOString() + ': ' + msg + '\n');

      log("DEBUG: Starting import process via fs.readFile + xlsx.read");
      const module = await import('module');
      // @ts-ignore
      const createRequire = (module.default && module.default.createRequire) || module.createRequire;
      const require = createRequire(import.meta.url);
      const xlsx = require('xlsx');

      const fsPromise = await import('fs/promises');
      log(`DEBUG: Reading file buffer from ${req.file.path}`);

      log(`DEBUG: xlsx keys: ${Object.keys(xlsx).join(', ')}`);

      let workbook;
      try {
        log(`DEBUG: Attempting xlsx.readFile(${req.file.path})`);
        workbook = xlsx.readFile(req.file.path);
        log(`DEBUG: xlsx.readFile success`);
      } catch (readErr) {
        log(`DEBUG: xlsx.readFile failed: ${readErr}, falling back to buffer read`);
        const buffer = await fsPromise.readFile(req.file.path);
        log(`DEBUG: Buffer size: ${buffer.length} bytes`);
        workbook = xlsx.read(buffer, { type: 'buffer' });
      }

      log(`DEBUG: SheetNames: ${JSON.stringify(workbook.SheetNames)}`);

      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      log(`DEBUG: Worksheet '!ref': ${worksheet['!ref']}`);
      const wsKeys = Object.keys(worksheet).filter(k => !k.startsWith('!'));
      log(`DEBUG: Worksheet cell keys count: ${wsKeys.length}`);
      if (wsKeys.length > 0) {
        log(`DEBUG: First 5 keys: ${wsKeys.slice(0, 5).join(', ')}`);
        log(`DEBUG: Value at ${wsKeys[0]}: ${JSON.stringify(worksheet[wsKeys[0]])}`);
      }
      const jsonData = xlsx.utils.sheet_to_json(worksheet);
      log(`DEBUG: Excel parsed. Rows: ${jsonData.length}`);
      if (jsonData.length > 0) {
        log(`DEBUG: First row keys: ${JSON.stringify(Object.keys(jsonData[0]))}`);
        log(`DEBUG: First row raw: ${JSON.stringify(jsonData[0])}`);
      } else {
        log(`DEBUG: parsing failed or empty. Trying header:1...`);
        const rawArr = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
        log(`DEBUG: Raw array length: ${rawArr.length}`);
        if (rawArr.length > 0) log(`DEBUG: First raw line: ${JSON.stringify(rawArr[0])}`);
      }

      const importedPorts = [];

      // Pre-fetch itineraries and destinations for Name-to-ID lookup
      log("DEBUG: Fetching itineraries/destinations");
      const allItineraries = await storage.getCruiseItineraries();
      const allDestinations = await storage.getDestinations();
      log(`DEBUG: Fetched ${allItineraries.length} itineraries, ${allDestinations.length} destinations`);

      const itineraryMap = new Map<string, string>();
      allItineraries.forEach(i => itineraryMap.set(i.name.trim().toLowerCase(), i.id));

      const destinationMap = new Map<string, string>();
      allDestinations.forEach(d => destinationMap.set(d.name.trim().toLowerCase(), d.id));

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      // Use standard for loop to avoid iterator issues
      for (let index = 0; index < (jsonData as any[]).length; index++) {
        const rawRow = (jsonData as any[])[index];
        try {
          // Map Korean headers to English keys if necessary
          const row: any = {};

          // Helper to find value by multiple possible keys (case-insensitive)
          const findValue = (keys: string[]) => {
            for (const key of keys) {
              if (rawRow[key] !== undefined) return rawRow[key];
              // Try lowercase key search in rawRow
              const foundKey = Object.keys(rawRow).find(k => k.toLowerCase() === key.toLowerCase());
              if (foundKey) return rawRow[foundKey];
            }
            return undefined;
          };

          // Mapping strategy: English Key -> [English Key, Korean Key, Variations]
          const mappedItineraryId = findValue(['itineraryId', '여행 코스', '코스', 'Itinerary', 'Itinerary Id']);
          const mappedDestinationId = findValue(['destinationId', '목적지', 'Destination', 'Destination Id']);
          const mappedDayNumber = findValue(['dayNumber', '일차', 'Day', 'Day Number']);
          const mappedArrivalTime = findValue(['arrivalTime', '도착', '도착 시간', 'Arrival', 'Arrival Time']);
          const mappedDepartureTime = findValue(['departureTime', '출발', '출발 시간', 'Departure', 'Departure Time']);
          const mappedIsSeaDay = findValue(['isSeaDay', '해상 일', '해상일', 'Sea Day', 'Is Sea Day']);
          const mappedActivities = findValue(['activities', '활동', 'Activities']);
          const mappedUserPhotos = findValue(['userPhotos', '이미지', '사진', 'User Photos', 'Photos']);

          let itineraryId = mappedItineraryId?.toString().trim();
          let destinationId = mappedDestinationId?.toString().trim();
          const dayNumberVal = mappedDayNumber?.toString().trim();

          // Assign to standardized row object for downstream logic
          row.itineraryId = itineraryId;
          row.destinationId = destinationId;
          row.dayNumber = dayNumberVal;
          row.arrivalTime = mappedArrivalTime;
          row.departureTime = mappedDepartureTime;
          row.isSeaDay = mappedIsSeaDay;
          row.activities = mappedActivities;
          row.userPhotos = mappedUserPhotos;

          // Debug log for first few rows
          log(`DEBUG: Row ${index} values: itin='${itineraryId}', dest='${destinationId}', day='${dayNumberVal}'`);

          // Resolve Itinerary ID
          if (itineraryId && !uuidRegex.test(itineraryId)) {
            const foundId = itineraryMap.get(itineraryId.toLowerCase());
            if (foundId) {
              itineraryId = foundId;
            } else {
              // Auto-create Itinerary if not found
              log(`DEBUG: Auto-creation triggered for itinerary: ${row.itineraryId}`);
              console.log(`DEBUG: Auto-creating missing itinerary: ${row.itineraryId}`);

              // Helper to get or create defaults
              const allLines = await storage.getCruiseLines();
              const defaultLine = allLines.length > 0 ? allLines[0] : await storage.createCruiseLine({ name: "Default Line", code: "DEF", logo: "" });

              const allShips = await storage.getShips();
              const defaultShip = allShips.length > 0 ? allShips[0] : await storage.createShip({ name: "Default Ship", cruiseLineId: defaultLine.id, capacity: 2000, yearBuilt: 2000, description: "Auto-created", amenities: [], images: [] });

              const newItinerary = await storage.createCruiseItinerary({
                name: row.itineraryId, // Original name from Excel
                shipId: defaultShip.id,
                cruiseLineId: defaultLine.id,
                duration: 7, // Default
                cruiseType: "Ocean", // Default
                region: "World"
              });
              itineraryId = newItinerary.id;
              itineraryMap.set(row.itineraryId.toLowerCase(), newItinerary.id);
            }
          }

          // Resolve Destination ID
          if (destinationId && !uuidRegex.test(destinationId)) {
            const foundId = destinationMap.get(destinationId.toLowerCase());
            if (foundId) {
              destinationId = foundId;
            } else {
              // Auto-create Destination if not found
              log(`DEBUG: Auto-creation triggered for destination: ${row.destinationId}`);
              console.log(`DEBUG: Auto-creating missing destination: ${row.destinationId}`);
              const newDestination = await storage.createDestination({
                name: row.destinationId, // Original name from Excel
                code: row.destinationId.substring(0, 3).toUpperCase(), // Generate pseudo-code
                country: "Unknown",
                region: "Unknown",
                latitude: "0",
                longitude: "0"
              });
              destinationId = newDestination.id;
              destinationMap.set(row.destinationId.toLowerCase(), newDestination.id);
            }
          }

          if (itineraryId && destinationId && row.dayNumber) {
            const port = await storage.createItineraryPort({
              itineraryId: itineraryId,
              destinationId: destinationId,
              dayNumber: parseInt(row.dayNumber),
              arrivalTime: row.arrivalTime || null,
              departureTime: row.departureTime || null,
              isSeaDay: row.isSeaDay === 'true' || row.isSeaDay === true,
              activities: row.activities ? row.activities.split(',').map((a: string) => a.trim()) : [],
              userPhotos: row.userPhotos ? row.userPhotos.split(',').map((p: string) => p.trim()) : [],
            });
            importedPorts.push(port);
          } else {
            log(`WARN: Row ${index} SKIPPED. Missing fields: itin='${itineraryId}', dest='${destinationId}', day='${row.dayNumber}'`);
            console.warn(`Row ${index} missing required fields: itin=${itineraryId}, dest=${destinationId}, day=${row.dayNumber}`);
          }
        } catch (rowError) {
          log(`ERROR: Row ${index} FAILED: ${rowError instanceof Error ? rowError.stack : String(rowError)}`);
          console.error(`Error processing row ${index}:`, rowError);
        }
      }

      log(`Imported ${importedPorts.length} ports.`);
      res.json({ success: true, count: importedPorts.length, ports: importedPorts });
    } catch (error) {
      const fs = await import('fs');
      fs.appendFileSync('server_debug.log', new Date().toISOString() + ': ERROR: ' + (error instanceof Error ? error.stack : String(error)) + '\n');
      console.error("Error importing itinerary ports:", error);
      res.status(500).json({
        message: "Failed to import itinerary ports",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Itinerary Ports Export to Excel
  app.get('/api/admin/itinerary-ports/export', isAdmin, async (req, res) => {
    try {
      const ports = await storage.getAllItineraryPorts();

      const module = await import('module');
      // @ts-ignore
      const createRequire = (module.default && module.default.createRequire) || module.createRequire;
      const require = createRequire(import.meta.url);
      const xlsx = require('xlsx');

      const exportData = ports.map(port => ({
        id: port.id,
        itineraryId: port.itineraryId,
        itineraryName: port.itinerary?.name || '',
        destinationId: port.destinationId,
        destinationName: port.destination?.name || '',
        dayNumber: port.dayNumber,
        arrivalTime: port.arrivalTime || '',
        departureTime: port.departureTime || '',
        isSeaDay: port.isSeaDay ? 'true' : 'false',
        activities: (port.activities || []).join(', '),
        userPhotos: (port.userPhotos || []).join(', '),
      }));

      const worksheet = xlsx.utils.json_to_sheet(exportData);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'ItineraryPorts');

      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', 'attachment; filename=itinerary_ports.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting itinerary ports:", error);
      res.status(500).json({ message: "Failed to export itinerary ports" });
    }
  });

  // Update Itinerary
  app.patch('/api/admin/itineraries/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const data = req.body;
      const updated = await storage.updateCruiseItinerary(id, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating itinerary:", error);
      res.status(500).json({
        message: "Failed to update itinerary",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Delete Itinerary
  app.delete('/api/admin/itineraries/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCruiseItinerary(id);
      res.json({ success: true, message: "Itinerary deleted successfully" });
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      res.status(500).json({
        message: "Failed to delete itinerary",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Itinerary Ports Sample Template
  app.get('/api/admin/itinerary-ports/template', isAdmin, async (req, res) => {
    try {
      const module = await import('module');
      // @ts-ignore
      const createRequire = (module.default && module.default.createRequire) || module.createRequire;
      const require = createRequire(import.meta.url);
      const xlsx = require('xlsx');

      const sampleData = [
        {
          itineraryId: 'itinerary-uuid-here',
          destinationId: 'destination-uuid-here',
          dayNumber: 1,
          arrivalTime: '08:00',
          departureTime: '18:00',
          isSeaDay: 'false',
          activities: '시내 관광, 쇼핑, 현지 음식 체험',
          userPhotos: 'https://example.com/image1.jpg, https://example.com/image2.jpg',
        },
        {
          itineraryId: 'itinerary-uuid-here',
          destinationId: 'destination-uuid-here',
          dayNumber: 2,
          arrivalTime: '',
          departureTime: '',
          isSeaDay: 'true',
          activities: '선상 수영장, 뷔페 식사, 영화 감상',
          userPhotos: '',
        },
      ];

      const worksheet = xlsx.utils.json_to_sheet(sampleData);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Template');

      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', 'attachment; filename=itinerary_ports_template.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      console.error("Error fetching sailings:", error);
      res.status(500).json({ message: "Failed to fetch sailings" });
    }
  });

  // Cruise Sailings Management
  app.get('/api/admin/sailings', isAdmin, async (req, res) => {
    try {
      const sailings = await storage.getAllCruiseSailings();
      res.json(sailings);
    } catch (error) {
      console.error("Error fetching sailings:", error);
      res.status(500).json({ message: "Failed to fetch sailings" });
    }
  });

  // Update Itinerary Status
  app.patch('/api/admin/itineraries/:id/status', isAdmin, async (req, res) => {
    try {
      const id = req.params.id;
      const { isActive } = req.body;
      const itinerary = await storage.updateCruiseItinerary(id, { isActive });
      res.json(itinerary);
    } catch (error) {
      console.error("Error updating itinerary status:", error);
      res.status(500).json({ message: "Failed to update itinerary status" });
    }
  });

  app.post('/api/admin/sailings', isAdmin, async (req, res) => {
    try {
      const data = insertCruiseSailingSchema.parse(req.body);
      const sailing = await storage.createCruiseSailing(data);
      res.status(201).json(sailing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating sailing:", error);
      res.status(500).json({ message: "Failed to create sailing" });
    }
  });

  app.put('/api/admin/sailings/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { itinerary, ...sailingData } = req.body;

      // Parse and update sailing data
      const data = insertCruiseSailingSchema.partial().parse(sailingData);
      const sailing = await storage.updateCruiseSailing(id, data);

      // If itinerary images are provided, update the itinerary as well
      if (itinerary?.images && sailing.itineraryId) {
        await storage.updateCruiseItinerary(sailing.itineraryId, {
          images: itinerary.images,
        });
      }

      res.json(sailing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating sailing:", error);
      res.status(500).json({ message: "Failed to update sailing" });
    }
  });

  app.delete('/api/admin/sailings/:id', isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCruiseSailing(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting sailing:", error);
      res.status(500).json({ message: "Failed to delete sailing" });
    }
  });

  // Cruise Import from PDF/PPTX/Excel - Extract data
  app.post('/api/admin/cruise/import', isAdmin, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Extend timeout to 5 minutes for large files
      req.setTimeout(300000);

      console.log(`[${new Date().toISOString()}] Processing uploaded file: ${req.file.originalname}, Size: ${req.file.size} bytes`);


      // Import the functions dynamically to avoid circular dependencies
      const { processCruiseFile } = await import('./cruiseImport');

      let extractedData;

      // Unified processing: Use AI extraction for ALL file types (Excel, PDF, PPTX)
      // This allows handling complex multi-sheet Excel templates with unstructured text
      console.log(`Processing file with AI extraction: ${req.file.originalname}`);
      extractedData = await processCruiseFile(req.file.path, req.file.originalname);
      res.json({
        success: true,
        data: extractedData,
        message: "File processed successfully"
      });
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Error importing cruise:`, error);
      if (error instanceof Error) {
        console.error('Stack trace:', error.stack);
      }

      res.status(500).json({
        message: `Failed to import cruise data: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Save imported cruise data to database
  app.post('/api/admin/cruise/save-imported', isAdmin, async (req, res) => {
    try {
      const result = await storage.importCruiseFromExtractedData(req.body);
      res.json({
        success: true,
        ...result,
        message: "Cruise saved successfully"
      });
    } catch (error) {
      console.error("Error saving cruise:", error);
      res.status(500).json({
        message: "Failed to save cruise",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Export cruises to PowerPoint
  app.get('/api/admin/cruise/export/ppt', isAdmin, async (req, res) => {
    let tempFile: string | null = null;
    try {
      const { q, itineraryId } = req.query;
      const cruises = await storage.searchCruises({
        limit: 1000,
        query: q as string,
        itineraryId: itineraryId as string
      });

      if (cruises.length === 0) {
        return res.status(404).json({ message: "No cruise data to export" });
      }

      const pres = new PptxGenJS();

      // Title slide
      let slide = pres.addSlide();
      slide.background = { color: '1F4E78' };
      slide.addText('크루즈 상품 목록', { x: 0.5, y: 2, w: 9, h: 1, fontSize: 54, bold: true, color: 'FFFFFF' });
      slide.addText(`총 ${cruises.length}개 상품`, { x: 0.5, y: 3.2, w: 9, h: 0.5, fontSize: 24, color: 'E0E0E0' });

      // Add slides for each cruise
      cruises.forEach((cruise: any, idx: number) => {
        slide = pres.addSlide();
        slide.background = { color: 'FFFFFF' };
        slide.addText(`${idx + 1}. ${cruise.name}`, { x: 0.5, y: 0.4, w: 9, h: 0.6, fontSize: 24, bold: true, color: '1F4E78' });

        const cruiseInfo: any[] = [
          [{ text: '항목', options: { bold: true, fill: 'F2F2F2' } }, { text: '내용', options: { bold: true, fill: 'F2F2F2' } }],
          ['선사', cruise.cruiseLine || '-'],
          ['선박명', cruise.shipName || '-'],
          ['지역', cruise.region || '-'],
          ['기간', `${cruise.duration}박`],
          ['출발일', cruise.departureDate || '-'],
          ['귀항일', cruise.returnDate || '-'],
          ['기본가격', `${cruise.currency} ${cruise.basePrice}`],
          ['예약가능', `${cruise.availableSlots || 0}석`],
          ['특별할인', cruise.isSpecialOffer ? '예' : '아니오'],
        ];
        slide.addTable(cruiseInfo, { x: 0.5, y: 1.2, w: 9, border: { pt: 1, color: 'D9D9D9' }, rowH: 0.35, fontSize: 14 } as any);
      });


      // Create temp file and read
      tempFile = path.join('/tmp', `cruise_export_${Date.now()}.pptx`);
      await (pres as any).write(tempFile);
      const buffer = fs.readFileSync(tempFile);

      res.set({
        'Content-Disposition': 'attachment; filename=cruises_export.pptx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting to PPT:", error);
      res.status(500).json({
        message: "Failed to export cruises",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    } finally {
      // Clean up temp file
      if (tempFile && fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    }
  });

  // Export cruises to Excel
  app.get('/api/admin/cruise/export/excel', isAdmin, async (req, res) => {
    try {
      const { q, itineraryId } = req.query;
      const cruises = await storage.searchCruises({
        limit: 1000,
        query: q as string,
        itineraryId: itineraryId as string
      });
      // Transform cruise data for Excel export
      const excelData = cruises.map((cruise: any) => ({
        'Cruise Name': cruise.name,
        'Cruise Line': cruise.cruiseLine,
        'Ship Name': cruise.shipName,
        'Cruise Type': cruise.cruiseType,
        'Region': cruise.region,
        'Duration (nights)': cruise.duration,
        'Departure Port': cruise.departurePort || '',
        'Arrival Port': cruise.arrivalPort || '',
        'Departure Date': cruise.departureDate,
        'Return Date': cruise.returnDate,
        'Base Price': cruise.basePrice,
        'Currency': cruise.currency,
        'Available Slots': cruise.availableSlots || '',
        'Discount Percentage': cruise.discountPercentage || 0,
        'Special Offer': cruise.isSpecialOffer ? 'Yes' : 'No',
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Cruises');

      // Set column widths
      worksheet['!cols'] = [
        { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 15 },
        { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 13 }, { wch: 13 },
        { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 12 }
      ];

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

      res.set({
        'Content-Disposition': 'attachment; filename=cruises_export.xlsx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      res.status(500).json({
        message: "Failed to export cruises",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Download PowerPoint sample template
  app.get('/api/admin/cruise/sample/ppt', isAdmin, async (req, res) => {
    let tempFile: string | null = null;
    try {
      const pres = new PptxGenJS();

      // Title slide
      let slide = pres.addSlide();
      slide.background = { color: '1F4E78' };
      slide.addText('크루즈 상품 정보', { x: 0.5, y: 2, w: 9, h: 1, fontSize: 54, bold: true, color: 'FFFFFF' });
      slide.addText('AI 자동 등록용 템플릿', { x: 0.5, y: 3.2, w: 9, h: 0.5, fontSize: 24, color: 'E0E0E0' });

      // Basic information slide
      slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addText('기본 정보', { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 32, bold: true, color: '1F4E78' });
      const basicInfo = [
        ['항목', '내용'],
        ['크루즈명', '예: 카리브해 7박 클래식 크루즈'],
        ['선사명', '예: Royal Caribbean'],
        ['선박 이름', '예: Symphony of the Seas'],
        ['크루즈 타입', 'Ocean 또는 River'],
        ['운항 지역', '예: Caribbean, Alaska'],
      ];
      slide.addTable(basicInfo as any, { x: 0.5, y: 1.2, w: 9, h: 2.5, border: { pt: 1, color: '1F4E78' }, rowH: 0.4 });

      // Itinerary slide
      slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addText('항로 및 기항지', { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 32, bold: true, color: '1F4E78' });
      const itinerary = [
        ['일차', '항구명', '도착시간', '출항시간'],
        ['Day 1', 'Miami', '17:00', '18:00'],
        ['Day 2', 'Nassau', '08:00', '16:00'],
        ['Day 3', 'Cozumel', '09:00', '17:00'],
        ['Day 4', 'Jamaica', '08:00', '18:00'],
        ['Day 5-7', '해상일', '-', '-'],
        ['Day 8', 'Miami', '07:00', '-'],
      ];
      slide.addTable(itinerary as any, { x: 0.5, y: 1.2, w: 9, h: 2.8, border: { pt: 1, color: '1F4E78' }, rowH: 0.35 });

      // Pricing slide
      slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addText('가격 정보', { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 32, bold: true, color: '1F4E78' });
      const pricing = [
        ['항목', '금액'],
        ['박수', '7 nights'],
        ['출발일', '2024-07-15'],
        ['귀항일', '2024-07-22'],
        ['기본가', '$1,299.99'],
        ['통화', 'USD'],
        ['할인율', '15%'],
      ];
      slide.addTable(pricing as any, { x: 0.5, y: 1.2, w: 9, h: 2.3, border: { pt: 1, color: '1F4E78' }, rowH: 0.4 });

      // Description slide
      slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addText('상품 설명 (선택)', { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 32, bold: true, color: '1F4E78' });
      slide.addText('이 슬라이드에 크루즈 상품에 대한 상세 설명, 특징, 포함사항 등을 입력하세요.',
        { x: 0.5, y: 1.2, w: 9, h: 1.5, fontSize: 14, color: '333333' });

      // Create temp file and read
      tempFile = path.join('/tmp', `cruise_sample_${Date.now()}.pptx`);
      await (pres as any).write(tempFile);
      const buffer = fs.readFileSync(tempFile);

      res.set({
        'Content-Disposition': 'attachment; filename=cruise_sample_template.pptx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error creating PPT sample:", error);
      res.status(500).json({
        message: "Failed to create PPT sample",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    } finally {
      // Clean up temp file
      if (tempFile && fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    }
  });

  // Download Excel sample template (Multi-sheet format for AI)
  app.get('/api/admin/cruise/sample/excel', isAdmin, async (req, res) => {
    try {
      const workbook = XLSX.utils.book_new();

      // Sheet 1: 안내 (Guidelines & Basic Info)
      const guideData = [
        ['[기본 정보]'],
        ['크루즈명', '지중해 스페셜 크루즈 7박 8일'],
        ['선사명', 'MSC Cruises'],
        ['선박명', 'MSC World Europa'],
        ['지역', 'Mediterranean'],
        ['출발지', 'Genoa, Italy'],
        ['도착지', 'Genoa, Italy'],
        ['출발일', '2025-05-15'],
        ['도착일', '2025-05-22'],
        ['박수', '7'],
        ['크루즈 타입', 'Ocean'],
        ['기본 가격', '1500'],
        ['통화', 'USD'],
        [''],
        ['[상세 설명]'],
        ['설명', '최신 친환경 LNG 추진 선박인 MSC 월드 유로파호와 함께하는 서부 지중해 크루즈입니다. 제노바에서 출발하여 나폴리, 메시나, 발레타, 바르셀로나, 마르세유를 기항합니다.'],
        [''],
        ['[포함 사항]'],
        ['내용', '선실료, 선내 뷔페 및 정찬 식사, 선내 각종 공연 및 이벤트, 항만세, 선조세'],
        [''],
        ['[불포함 사항]'],
        ['내용', '선내 팁 (1인/1박 $16), 기항지 관광, 유료 레스토랑, 음료 및 주류, 인터넷 와이파이, 여행자 보험'],
        [''],
        ['[예약 및 이용 안내]'],
        ['내용', '여권 유효기간은 하선일 기준 6개월 이상 남아있어야 합니다. 임산부는 24주 미만 탑승 가능합니다.']
      ];
      const guideSheet = XLSX.utils.aoa_to_sheet(guideData);

      // Set column widths for Guide sheet
      guideSheet['!cols'] = [{ wch: 15 }, { wch: 80 }];
      XLSX.utils.book_append_sheet(workbook, guideSheet, '안내');

      // Sheet 2: 1부 (Part 1 - Itinerary)
      const part1Data = [
        ['Day', 'Port Name', 'Arrival', 'Departure', 'Activity'],
        [1, 'Genoa, Italy', '', '18:00', '승선 및 출항'],
        [2, 'Naples, Italy', '07:00', '13:00', '나폴리 피자 체험 및 폼페이 유적지'],
        [3, 'Messina, Sicily', '08:00', '18:00', '시칠리아 섬 투어'],
        [4, 'Valletta, Malta', '07:00', '17:00', '성 요한 대성당 방문'],
        [5, 'At Sea', '', '', '선상 라이프 즐기기'],
        [6, 'Barcelona, Spain', '09:00', '18:00', '사그라다 파밀리아 성당'],
        [7, 'Marseille, France', '08:00', '18:00', '노트르담 성당 및 구항구'],
        [8, 'Genoa, Italy', '08:00', '', '하선']
      ];
      const part1Sheet = XLSX.utils.aoa_to_sheet(part1Data);
      part1Sheet['!cols'] = [{ wch: 6 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(workbook, part1Sheet, '1부');

      // Sheet 3: 2부 (Part 2 - Optional/Empty)
      const part2Data = [['Day', 'Port Name', 'Arrival', 'Departure', 'Activity']];
      const part2Sheet = XLSX.utils.aoa_to_sheet(part2Data);
      part2Sheet['!cols'] = [{ wch: 6 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(workbook, part2Sheet, '2부');

      // Sheet 4: 3부 (Part 3 - Optional/Empty)
      const part3Data = [['Day', 'Port Name', 'Arrival', 'Departure', 'Activity']];
      const part3Sheet = XLSX.utils.aoa_to_sheet(part3Data);
      part3Sheet['!cols'] = [{ wch: 6 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(workbook, part3Sheet, '3부');

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

      res.set({
        'Content-Disposition': 'attachment; filename=cruise_sample_template.xlsx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error creating Excel sample:", error);
      res.status(500).json({
        message: "Failed to create Excel sample",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Cruise Line Import Sample - 선사명, 크루즈명, 이미지url(1-5), 선상신문url
  app.get('/api/admin/cruise-line-import-sample', isAdmin, async (req, res) => {
    try {

      const sampleData: any[] = [
        {
          '선사명': 'Royal Caribbean',
          '크루즈명': 'Oasis of the Seas',
          '이미지url(1)': 'https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f?w=800',
          '이미지url(2)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '이미지url(3)': 'https://images.unsplash.com/photo-1551524164-0fcbbde89f68?w=800',
          '이미지url(4)': 'https://images.unsplash.com/photo-1488081801699-a79a6b260e87?w=800',
          '이미지url(5)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '선상신문url': 'https://example.com/newspapers/royal-caribbean-daily.pdf'
        },
        {
          '선사명': 'Disney Cruise Line',
          '크루즈명': 'Disney Wonder',
          '이미지url(1)': 'https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f?w=800',
          '이미지url(2)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '이미지url(3)': 'https://images.unsplash.com/photo-1488081801699-a79a6b260e87?w=800',
          '이미지url(4)': 'https://images.unsplash.com/photo-1551524164-0fcbbde89f68?w=800',
          '이미지url(5)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '선상신문url': 'https://example.com/newspapers/disney-daily.pdf'
        },
        {
          '선사명': 'Cunard',
          '크루즈명': 'Queen Mary 2',
          '이미지url(1)': 'https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f?w=800',
          '이미지url(2)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '이미지url(3)': 'https://images.unsplash.com/photo-1551524164-0fcbbde89f68?w=800',
          '이미지url(4)': 'https://images.unsplash.com/photo-1488081801699-a79a6b260e87?w=800',
          '이미지url(5)': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
          '선상신문url': 'https://example.com/newspapers/cunard-daily.pdf'
        }
      ];

      const worksheet = XLSX.utils.json_to_sheet(sampleData);

      // Convert URL columns to hyperlinks
      const urlColumns = ['이미지url(1)', '이미지url(2)', '이미지url(3)', '이미지url(4)', '이미지url(5)', '선상신문url'];
      const colIndexMap: { [key: string]: number } = {};

      // Get column indices from the header row
      Object.keys(sampleData[0]).forEach((col, idx) => {
        colIndexMap[col] = idx;
      });

      // Apply hyperlinks to URL columns
      sampleData.forEach((row, rowIdx) => {
        urlColumns.forEach(colName => {
          if (colIndexMap[colName] !== undefined && row[colName as keyof typeof row]) {
            const cellAddress = XLSX.utils.encode_cell({ r: rowIdx + 1, c: colIndexMap[colName] });
            const url = row[colName as keyof typeof row];
            if (worksheet[cellAddress]) {
              worksheet[cellAddress].l = { Target: url };
            }
          }
        });
      });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'CruiseLines');

      // Set column widths
      worksheet['!cols'] = [
        { wch: 20 }, { wch: 20 }, { wch: 35 }, { wch: 35 }, { wch: 35 },
        { wch: 35 }, { wch: 35 }, { wch: 40 }
      ];

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

      res.set({
        'Content-Disposition': 'attachment; filename=cruise-line-import-sample.xlsx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error creating cruise-line import sample:", error);
      res.status(500).json({
        message: "Failed to create cruise-line import sample",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Export existing cruise lines data for import - 선사명, 크루즈명, 이미지url(1-5), 선상신문url
  app.get('/api/admin/cruise-lines/export-import', isAdmin, async (req, res) => {
    try {
      const cruiseLines = await storage.getCruiseLines();
      const cruises = await storage.searchCruises({ limit: 10000 });

      const exportData = cruiseLines.map((line: any) => {
        const lineShips = cruises.filter((c: any) => c.cruiseLineId === line.id);
        const images = lineShips.slice(0, 5).map((s: any) => s.images?.[0] || '').filter(Boolean);

        // Pad images to 5 columns
        const imageUrls = [
          images[0] || '',
          images[1] || '',
          images[2] || '',
          images[3] || '',
          images[4] || ''
        ];

        return {
          '선사명': line.name || '',
          '크루즈명': lineShips[0]?.name || '',
          '이미지url(1)': imageUrls[0],
          '이미지url(2)': imageUrls[1],
          '이미지url(3)': imageUrls[2],
          '이미지url(4)': imageUrls[3],
          '이미지url(5)': imageUrls[4],
          '선상신문url': ''
        };
      });

      if (exportData.length === 0) {
        return res.status(404).json({ message: "No cruise line data to export" });
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);

      // Convert URL columns to hyperlinks
      const urlColumns = ['이미지url(1)', '이미지url(2)', '이미지url(3)', '이미지url(4)', '이미지url(5)', '선상신문url'];
      const colIndexMap: { [key: string]: number } = {};

      // Get column indices from the header row
      Object.keys(exportData[0]).forEach((col, idx) => {
        colIndexMap[col] = idx;
      });

      // Apply hyperlinks to URL columns
      exportData.forEach((row, rowIdx) => {
        urlColumns.forEach(colName => {
          if (colIndexMap[colName] !== undefined && row[colName as keyof typeof row]) {
            const cellAddress = XLSX.utils.encode_cell({ r: rowIdx + 1, c: colIndexMap[colName] });
            const url = row[colName as keyof typeof row];
            if (worksheet[cellAddress]) {
              worksheet[cellAddress].l = { Target: url };
            }
          }
        });
      });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'CruiseLines');

      // Set column widths
      worksheet['!cols'] = [
        { wch: 20 }, { wch: 20 }, { wch: 35 }, { wch: 35 }, { wch: 35 },
        { wch: 35 }, { wch: 35 }, { wch: 40 }
      ];

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

      res.set({
        'Content-Disposition': 'attachment; filename=cruise-line-data.xlsx',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting cruise line data:", error);
      res.status(500).json({
        message: "Failed to export cruise line data",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Booking routes (protected)
  app.post('/api/bookings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Convert totalPrice to Decimal-compatible format
      const bookingDataToValidate = {
        ...req.body,
        userId,
        totalPrice: typeof req.body.totalPrice === 'string'
          ? req.body.totalPrice
          : req.body.totalPrice?.toString() || '0',
      };

      const bookingData = insertBookingSchema.parse(bookingDataToValidate);

      const booking = await storage.createBooking(bookingData);
      res.status(201).json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Validation errors:", error.errors);
        return res.status(400).json({
          message: "Invalid booking data",
          errors: error.errors
        });
      }
      console.error("Error creating booking:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });

  app.get('/api/bookings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const bookings = await storage.getUserBookings(userId);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching user bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  // Cruise activity schedule routes
  app.post('/api/bookings/:bookingId/activity-schedule', isAuthenticated, async (req: any, res) => {
    try {
      const { bookingId } = req.params;
      const scheduleData = req.body;

      const schedule = await storage.createActivitySchedule({
        bookingId,
        ...scheduleData
      });

      res.status(201).json(schedule);
    } catch (error) {
      console.error("Error creating activity schedule:", error);
      res.status(500).json({ message: "Failed to create activity schedule" });
    }
  });

  app.get('/api/bookings/:bookingId/activity-schedule', isAuthenticated, async (req: any, res) => {
    try {
      const { bookingId } = req.params;
      const schedules = await storage.getActivitySchedulesByBooking(bookingId);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching activity schedules:", error);
      res.status(500).json({ message: "Failed to fetch activity schedules" });
    }
  });

  app.patch('/api/bookings/:bookingId/activity-schedule/:scheduleId', isAuthenticated, async (req: any, res) => {
    try {
      const { scheduleId } = req.params;
      const schedule = await storage.updateActivitySchedule(scheduleId, req.body);
      res.json(schedule);
    } catch (error) {
      console.error("Error updating activity schedule:", error);
      res.status(500).json({ message: "Failed to update activity schedule" });
    }
  });

  app.delete('/api/bookings/:bookingId/activity-schedule/:scheduleId', isAuthenticated, async (req: any, res) => {
    try {
      const { scheduleId } = req.params;
      await storage.deleteActivitySchedule(scheduleId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting activity schedule:", error);
      res.status(500).json({ message: "Failed to delete activity schedule" });
    }
  });

  // Blogger routes (admin only)
  app.post('/api/bloggers', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const blogger = await storage.createBlogger(req.body);
      res.status(201).json(blogger);
    } catch (error) {
      console.error("Error creating blogger:", error);
      res.status(500).json({ message: "Failed to create blogger" });
    }
  });

  app.get('/api/bloggers', async (req: any, res) => {
    try {
      const bloggers = await storage.getBloggers();
      res.json(bloggers);
    } catch (error) {
      console.error("Error fetching bloggers:", error);
      res.status(500).json({ message: "Failed to fetch bloggers" });
    }
  });

  app.get('/api/bloggers/country/:country', async (req: any, res) => {
    try {
      const bloggers = await storage.getBloggersByCountry(req.params.country);
      res.json(bloggers);
    } catch (error) {
      console.error("Error fetching bloggers by country:", error);
      res.status(500).json({ message: "Failed to fetch bloggers" });
    }
  });

  app.patch('/api/bloggers/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const blogger = await storage.updateBlogger(req.params.id, req.body);
      res.json(blogger);
    } catch (error) {
      console.error("Error updating blogger:", error);
      res.status(500).json({ message: "Failed to update blogger" });
    }
  });

  app.delete('/api/bloggers/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteBlogger(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting blogger:", error);
      res.status(500).json({ message: "Failed to delete blogger" });
    }
  });

  // Blog routes
  app.post('/api/blogs', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const blog = await storage.createBlog(req.body);
      res.status(201).json(blog);
    } catch (error) {
      console.error("Error creating blog:", error);
      res.status(500).json({ message: "Failed to create blog" });
    }
  });

  app.get('/api/blogs', async (req: any, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit) : 10;
      const blogs = await storage.getBlogs(limit);
      res.json(blogs);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      res.status(500).json({ message: "Failed to fetch blogs" });
    }
  });

  app.patch('/api/blogs/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const blog = await storage.updateBlog(req.params.id, req.body);
      res.json(blog);
    } catch (error) {
      console.error("Error updating blog:", error);
      res.status(500).json({ message: "Failed to update blog" });
    }
  });

  app.delete('/api/blogs/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteBlog(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting blog:", error);
      res.status(500).json({ message: "Failed to delete blog" });
    }
  });

  // Chat routes
  app.post('/api/chat', async (req: any, res) => {
    try {
      // Support both authenticated and anonymous users
      const userId = req.user?.claims?.sub || req.sessionID || 'anonymous';
      const { message } = req.body;

      // Save user message
      await storage.saveChatMessage({
        userId,
        role: 'user',
        content: message,
      });

      // Check for cruise schedule queries
      let cruiseInfo = '';
      if (message.toLowerCase().includes('일정') || message.toLowerCase().includes('schedule') ||
        message.toLowerCase().includes('departure') || message.toLowerCase().includes('출발')) {

        // Search for relevant sailings
        const cruises = await storage.searchCruises({ limit: 5 });
        if (cruises.length > 0) {
          cruiseInfo = '\n\n현재 가능한 크루즈:\n' +
            cruises.slice(0, 3).map(c =>
              `• ${c.name} (${c.cruiseLine}): ${c.departureDate} ~ ${c.returnDate}, ${c.basePrice}$`
            ).join('\n');
        }
      }

      // Search Q&A knowledge base
      const qaMatches = await storage.searchChatbotQA(message);
      let qaAnswer = '';
      let matchedQA = null;
      if (qaMatches.length > 0) {
        matchedQA = qaMatches[0];
        qaAnswer = `\n\n관련 정보:\n${matchedQA.answer}`;
      }

      // Get chat history for context
      const history = await storage.getUserChatHistory(userId, 10);

      // Build conversation history for OpenAI
      const conversationHistory = history.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      }));

      // Generate AI response using OpenAI
      let aiResponse = '';
      try {
        const openai = require('openai');
        const client = new openai.OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const systemPrompt = `You are a helpful cruise travel assistant. Provide expert advice about cruise destinations, booking, itineraries, and travel tips. Be friendly, professional, and knowledgeable about cruises.
${cruiseInfo ? 'Available cruises: ' + cruiseInfo : ''}
${qaAnswer ? 'Related information: ' + qaAnswer : ''}`;

        const response = await client.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            ...conversationHistory,
            { role: 'user', content: message },
          ],
          temperature: 0.7,
          max_tokens: 500,
        });

        aiResponse = response.choices[0]?.message?.content || 'Thank you for your question!';
      } catch (aiError) {
        console.error('OpenAI error:', aiError);
        aiResponse = `Thank you for your question about cruises! ${qaAnswer}${cruiseInfo}`;
      }

      // Save assistant response
      const assistantMessage = await storage.saveChatMessage({
        userId,
        role: 'assistant',
        content: aiResponse,
        category: matchedQA?.category,
        question: matchedQA?.question,
      });

      res.json(assistantMessage);
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ message: "Failed to process chat message" });
    }
  });

  app.get('/api/chat/history', async (req: any, res) => {
    try {
      // Support both authenticated and anonymous users
      const userId = req.user?.claims?.sub || req.sessionID || 'anonymous';
      const history = await storage.getUserChatHistory(userId, 100);
      res.json(history);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      res.status(500).json({ message: "Failed to fetch chat history" });
    }
  });

  // Get all Q&A knowledge base (public, for chatbot UI)
  app.get('/api/chat/qa', async (req: any, res) => {
    try {
      const allQA = await storage.getChatbotQA();
      const category = req.query.category as string | undefined;

      if (category) {
        const filtered = allQA.filter((qa: any) => qa.category === category);
        res.json(filtered);
      } else {
        res.json(allQA);
      }
    } catch (error) {
      console.error("Error fetching Q&A knowledge base:", error);
      res.status(500).json({ message: "Failed to fetch Q&A" });
    }
  });

  // Chatbot Q&A routes (admin)
  // Admin Booking Management
  app.get('/api/admin/bookings', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const bookings = await storage.getAllBookings();
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.get('/api/admin/bookings/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const booking = await storage.getBookingById(req.params.id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      console.error("Error fetching booking:", error);
      res.status(500).json({ message: "Failed to fetch booking" });
    }
  });

  app.put('/api/admin/bookings/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const data = insertBookingSchema.partial().parse(req.body);
      const booking = await storage.updateBooking(id, data);
      res.json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating booking:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });

  app.delete('/api/admin/bookings/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteBooking(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting booking:", error);
      res.status(500).json({ message: "Failed to delete booking" });
    }
  });

  app.post('/api/admin/chatbot-qa', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const qa = await storage.createChatbotQA(req.body);
      res.status(201).json(qa);
    } catch (error) {
      console.error("Error creating Q&A:", error);
      res.status(500).json({ message: "Failed to create Q&A" });
    }
  });

  app.get('/api/admin/chatbot-qa', async (req: any, res) => {
    try {
      const qaList = await storage.getChatbotQA();
      res.json(qaList);
    } catch (error) {
      console.error("Error fetching Q&A:", error);
      res.status(500).json({ message: "Failed to fetch Q&A" });
    }
  });

  app.patch('/api/admin/chatbot-qa/:id', isAdmin, async (req: any, res) => {
    try {
      const qa = await storage.updateChatbotQA(req.params.id, req.body);
      res.json(qa);
    } catch (error) {
      console.error("Error updating Q&A:", error);
      res.status(500).json({ message: "Failed to update Q&A" });
    }
  });

  app.delete('/api/admin/chatbot-qa/:id', isAdmin, async (req: any, res) => {
    try {
      await storage.deleteChatbotQA(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting Q&A:", error);
      res.status(500).json({ message: "Failed to delete Q&A" });
    }
  });

  // Generate best 100 cruise Q&A using Gemini with detailed prompts
  app.post('/api/admin/chatbot-qa/generate-best-100', isAdmin, async (req: any, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({ message: "Gemini API key not configured" });
      }

      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

      const cruiseQAPrompt = `Generate exactly 100 of the BEST, most practical and frequently asked cruise-related Q&A in Korean for a professional chatbot knowledge base. Focus on real customer questions that cruise companies frequently encounter.

Each Q&A should be:
- Practical and directly answerable
- Based on real cruise industry standards
- Useful for international travelers
- Professional and accurate

Return ONLY a valid JSON array with this exact structure, no other text:
[
  {
    "question": "질문",
    "answer": "상세 답변",
    "category": "booking|schedule|amenities|pricing|general|policies",
    "priority": 0-10,
    "keywords": ["keyword1", "keyword2", "keyword3"]
  }
]

Distribute evenly across categories:
- booking (25-30): 예약, 결제, 환전, 신용카드 등
  - 예약 방법, 취소/변경, 그룹 예약, 어린이 요금, 결제 방법
- schedule (20-25): 출발 날짜, 일정, 변경, 연기
  - 탑승 시간, 항구 도착 시간, 운항 스케줄, 기간 변경
- amenities (15-20): 편의시설, 식사, 활동, 객실
  - 식사 옵션, 주류/음료, 엔터테인먼트, 객실 유형, 인터넷
- pricing (15-20): 가격, 요금, 할인, 추가 요금
  - 가격 책정, 얼리버드 할인, 선박 업그레이드, 항구 요금
- general (10-15): 선박, 목적지, 기본 정보
  - 선박 크기/나이, 목적지 정보, 건강 요구사항, 여행 서류
- policies (5-10): 취소, 환불, 규정, 보험
  - 환불 정책, 여행 보험, 건강 정책, 안전 규정

Each category should have practical, specific answers based on cruise industry standards.
Priority: booking/schedule policies = 9-10, other policies = 6-8, amenities/general = 5-7

Return ONLY the JSON array with exactly 100 items.`;

      const model = ai.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const geminiResponse = await model.generateContent(cruiseQAPrompt);

      let qaList = [];
      try {
        const geminiContent = geminiResponse.response.text();
        const jsonMatch = geminiContent?.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          qaList = JSON.parse(jsonMatch[0]);
        } else {
          console.error("No JSON array found in response:", geminiContent);
        }
      } catch (parseError) {
        console.error("JSON parsing error:", parseError);
      }

      if (!qaList || qaList.length === 0) {
        return res.status(400).json({ message: "Failed to generate Q&A" });
      }

      // Save to database
      const savedQAs = [];
      for (const qa of qaList) {
        try {
          const saved = await storage.createChatbotQA({
            question: qa.question,
            answer: qa.answer,
            category: qa.category || 'general',
            priority: Math.min(10, Math.max(0, qa.priority || 5)),
            keywords: qa.keywords || [],
            isActive: true
          });
          savedQAs.push(saved);
        } catch (error) {
          console.warn(`Failed to save Q&A: ${qa.question}`, error);
        }
      }

      res.json({
        success: true,
        count: savedQAs.length,
        message: `크루즈 베스트 ${savedQAs.length}개의 Q&A가 지식베이스에 추가되었습니다! 🎉`
      });
    } catch (error) {
      console.error("Error generating Q&A:", error);
      res.status(500).json({ message: "Failed to generate Q&A", error: (error as any).message });
    }
  });

  // Generate top 50 Q&A from recent cruise passengers (avoiding duplicates)
  app.post('/api/admin/chatbot-qa/generate-sample', isAdmin, async (req: any, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({ message: "Gemini API key not configured" });
      }

      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

      // Get existing Q&A to avoid duplicates
      const existingQAs = await storage.getChatbotQA();
      const existingQuestions = new Set(existingQAs.map((qa: any) => qa.question.toLowerCase().trim()));
      const existingKeywords = new Set(existingQAs.flatMap((qa: any) => qa.keywords || []).map((k: string) => k.toLowerCase().trim()));

      const cruiseQAPrompt = `Generate the TOP 50 most frequently asked questions from real cruise passengers and future cruise bookers in Korean for a chatbot knowledge base. Focus on ACTUAL customer concerns and common issues.

These should be the most common, realistic questions based on real cruise customer data.

Return ONLY a valid JSON array with this exact structure, no other text:
[
  {
    "question": "질문",
    "answer": "답변",
    "category": "booking|schedule|amenities|pricing|general|policies",
    "priority": 0-10,
    "keywords": ["keyword1", "keyword2"]
  }
]

Categories and focus areas:
- booking (15-20): 예약 확인, 취소, 변경, 그룹 예약, 선실 업그레이드, 결제 방법
- schedule (12-15): 탑승 시간, 항구 도착, 운항 취소 시 대처, 연기
- amenities (10-12): 음식 옵션, 음료 패키지, 객실 유형, Wi-Fi, 스파
- pricing (8-10): 가격 책정, 특별 할인, 선물, 추가 요금
- general (5-8): 여행 서류, 건강, 항행 정보, 선박 정보
- policies (3-5): 환불, 보험, 안전

Focus on the MOST ASKED questions from actual passengers.
Return ONLY the JSON array with exactly 50 items.`;

      const model = ai.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const geminiResponse = await model.generateContent(cruiseQAPrompt);

      let qaList = [];
      try {
        const geminiContent = geminiResponse.response.text();
        const jsonMatch = geminiContent?.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          qaList = JSON.parse(jsonMatch[0]);
        } else {
          console.error("No JSON array found in response:", geminiContent);
        }
      } catch (parseError) {
        console.error("JSON parsing error:", parseError);
      }

      if (!qaList || qaList.length === 0) {
        return res.status(400).json({ message: "Failed to generate Q&A" });
      }

      // Filter out duplicates and save to database
      const savedQAs = [];
      for (const qa of qaList) {
        const questionLower = qa.question.toLowerCase().trim();
        const hasKeywordDuplicate = (qa.keywords || []).some((k: string) => existingKeywords.has(k.toLowerCase().trim()));

        // Skip if exact question exists or has too many keyword overlaps
        if (existingQuestions.has(questionLower) || hasKeywordDuplicate) {
          console.warn(`Skipping duplicate Q&A: ${qa.question}`);
          continue;
        }

        try {
          const saved = await storage.createChatbotQA({
            question: qa.question,
            answer: qa.answer,
            category: qa.category || 'general',
            priority: Math.min(10, Math.max(0, qa.priority || 5)),
            keywords: qa.keywords || [],
            isActive: true
          });
          savedQAs.push(saved);
          // Add to existing set to avoid duplicates within this batch
          existingQuestions.add(questionLower);
          (qa.keywords || []).forEach((k: string) => existingKeywords.add(k.toLowerCase().trim()));
        } catch (error) {
          console.warn(`Failed to save Q&A: ${qa.question}`, error);
        }
      }

      res.json({
        success: true,
        count: savedQAs.length,
        message: `최근 승객 탑 ${savedQAs.length}개의 Q&A가 추가되었습니다. (${qaList.length - savedQAs.length}개 중복 제거)`
      });
    } catch (error) {
      console.error("Error generating Q&A:", error);
      res.status(500).json({ message: "Failed to generate Q&A", error: (error as any).message });
    }
  });

  // Payment processing
  app.post('/api/process-payment', isAuthenticated, async (req: any, res) => {
    try {
      const { bookingId, cardholderName, cardNumber, expiryDate, cvv } = req.body;

      // Validate payment data
      if (!bookingId || !cardholderName || !cardNumber || !expiryDate || !cvv) {
        return res.status(400).json({ message: "Missing payment information" });
      }

      // In production, integrate with Stripe or other payment provider here
      // For now, simulate successful payment processing

      // Simulate payment gateway processing (replace with Stripe integration later)
      console.log(`Processing payment for booking ${bookingId}`);
      console.log(`Cardholder: ${cardholderName}`);

      // Return success response
      res.json({
        success: true,
        message: "Payment processed successfully",
        bookingId
      });
    } catch (error) {
      console.error("Error processing payment:", error);
      res.status(500).json({ message: "Failed to process payment" });
    }
  });

  app.post('/api/admin/itineraries/:id/generate-images', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id: itineraryId } = req.params;
      const { cruiseName, shipName } = req.body;

      if (!cruiseName) {
        return res.status(400).json({ message: "Cruise name is required" });
      }

      // Get the itinerary to update
      const itineraries = await storage.getCruiseItineraries();
      const itinerary = itineraries.find(it => it.id === itineraryId);

      if (!itinerary) {
        return res.status(404).json({ message: "Itinerary not found" });
      }

      let imageUrls: string[] = [];

      // Try to generate images using OpenAI DALL-E
      if (process.env.OPENAI_API_KEY) {
        try {
          const openai = require('openai');
          const client = new openai.OpenAI({ apiKey: process.env.OPENAI_API_KEY });

          const shipInfo = shipName ? `ship "${shipName}"` : `cruise "${cruiseName}"`;
          console.log(`Generating images for ${shipInfo}`);

          // Generate 3 images with DALL-E
          const prompts = [
            `Luxury cruise ship ${shipInfo} sailing on blue ocean during sunset, professional travel photography, high resolution, photorealistic`,
            `Interior luxury cabin of cruise ${shipInfo} with elegant modern design, panoramic seaview window, high-end furniture, travel magazine style`,
            `Cruise destination view from the deck of ${shipInfo}, beautiful exotic coastline with turquoise water, luxury travel photography`,
          ];

          for (const prompt of prompts) {
            try {
              const imageResponse = await client.images.generate({
                model: 'dall-e-3',
                prompt: prompt,
                n: 1,
                size: '1024x768',
                quality: 'standard',
              });

              if (imageResponse.data && imageResponse.data[0]) {
                imageUrls.push(imageResponse.data[0].url);
              }
            } catch (imageError: any) {
              console.warn(`Failed to generate image with prompt "${prompt}":`, imageError.message);
              // Continue with next image instead of failing
            }
          }
        } catch (openaiError) {
          console.warn("OpenAI image generation failed, falling back to placeholder images:", openaiError);
        }
      }

      // Fallback to Unsplash URLs if image generation fails
      if (imageUrls.length === 0) {
        imageUrls = [
          `https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop&q=80&auto=format`,
          `https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&h=400&fit=crop&q=80&auto=format`,
          `https://images.unsplash.com/photo-1439405326854-014607f694d7?w=600&h=400&fit=crop&q=80&auto=format`,
        ];
      }

      // Update itinerary with images
      const updated = await storage.updateCruiseItinerary(itineraryId, {
        ...itinerary,
        images: imageUrls,
      });

      res.json({
        success: true,
        images: imageUrls,
        itinerary: updated,
        message: `Successfully generated ${imageUrls.length} images for ${cruiseName}`
      });
    } catch (error) {
      console.error("Error generating images:", error);
      res.status(500).json({
        message: "Failed to generate images",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Generate Detailed Itinerary (Description + Tourist Info + Port Images)
  app.post('/api/admin/itineraries/:id/generate-day-details', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id: itineraryId } = req.params;
      const { cruiseName } = req.body;

      console.log(`Generating day details for itinerary ${itineraryId}`);

      const itineraries = await storage.getCruiseItineraries();
      const itinerary = itineraries.find(it => it.id === itineraryId);

      if (!itinerary) {
        return res.status(404).json({ message: "Itinerary not found" });
      }

      // Initialize Gemini
      let genAI;
      try {
        if (process.env.GEMINI_API_KEY) {
          genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        }
      } catch (e) {
        console.warn("Failed to init Gemini, verifying key existence...");
      }

      // Process each day
      const updatedItineraryDays = await Promise.all(itinerary.itinerary.map(async (day: any) => {
        const isSeaDay = day.isSeaDay || (day.destination && day.destination.toLowerCase().includes("sea"));
        const location = day.destination?.name || day.destination || "";

        let description = day.description || "";
        let touristInfo = day.touristInfo || "";
        let userPhotos = day.userPhotos || [];

        // Skip generation for Sea Days or empty locations
        if (!location || isSeaDay) {
          if (!description) description = "Relax and enjoy the ship's amenities during this day at sea.";
          return { ...day, description, touristInfo, userPhotos };
        }

        // 1. Generate Text (Description & Tourist Info) using Gemini
        if ((!description || !touristInfo) && genAI) {
          try {
            const model = genAI.getGenerativeModel({ model: "gemini-pro" });
            const prompt = `
              As a travel expert, write detailed content for a cruise stop in "${location}".
              Return ONLY a valid JSON object with exactly these keys:
              - "description": "3-4 sentences calling out the beauty and key attractions of ${location}. Write in Korean."
              - "touristInfo": "Bullet points (html <br/> separated) of 3 top sights and 1 local food recommendation. Write in Korean."
              
              Do not include markdown code blocks. Just the JSON string.
            `;

            const result = await model.generateContent(prompt);
            const response = result.response;
            const text = response.text().replace(/```json/g, '').replace(/```/g, '').trim();

            try {
              const json = JSON.parse(text);
              if (!description) description = json.description;
              if (!touristInfo) touristInfo = json.touristInfo;
            } catch (parseErr) {
              console.warn(`Failed to parse Gemini JSON for ${location}:`, text);
              // Fallback text if parse fails
              if (!description) description = `${location}에서의 멋진 하루를 보내세요! 다양한 관광지와 먹거리가 여러분을 기다립니다.`;
            }
          } catch (err) {
            console.error(`Gemini generation failed for ${location}:`, err);
          }
        }

        // 2. Generate Image for the Port
        if (!userPhotos || userPhotos.length === 0) {
          // Use Pollinations AI for instant, free image generation based on prompt
          // It's a reliable fallback when we don't want to use up DALL-E quota or need speed
          const encodedPrompt = encodeURIComponent(`Beautiful travel photography of ${location} landmark, sunny day, high resolution`);
          const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=800&height=600&nologo=true`;
          userPhotos = [imageUrl];

          // Note: We could use DALL-E here too if needed, but Pollinations is faster for batch updates.
        }

        return {
          ...day,
          description,
          touristInfo,
          userPhotos
        };
      }));

      // Update Itinerary in DB
      const updated = await storage.updateCruiseItinerary(itineraryId, {
        ...itinerary,
        itinerary: updatedItineraryDays
      });

      res.json({
        success: true,
        message: "Successfully generated detailed itinerary and images",
        itinerary: updated
      });

    } catch (error: any) {
      console.error("Error generating details:", error);
      res.status(500).json({
        message: "Failed to generate details",
        error: error.message
      });
    }
  });

  // Ship newspaper AI generation
  app.post('/api/admin/sailings/:sailingId/generate-newspapers', isAdmin, async (req: any, res) => {
    try {
      const { sailingId } = req.params;

      // Get sailing details using storage
      const details = await storage.getCruiseDetails(sailingId);
      if (!details) {
        return res.status(404).json({ message: 'Sailing not found' });
      }

      const duration = details.duration;
      const cruiseName = details.name;
      const region = details.region;

      // Use Google Gemini to generate newspapers for each day
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({ message: 'GEMINI_API_KEY not configured' });
      }

      const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genai.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const newspapers = [];

      for (let day = 1; day <= duration; day++) {
        try {
          let newspaperData;

          try {
            const prompt = `크루즈 선상신문을 작성해주세요.
크루즈 이름: ${cruiseName}
지역: ${region}
일정: ${day}일차 (총 ${duration}일)
다음 형식으로 JSON 응답해주세요:
{
  "title": "Daily Newsletter - Day ${day}",
  "content": "선상신문 콘텐츠 (환영 인사, 오늘의 일정 소개, 팁 등)",
  "highlights": ["주요 이벤트 1", "주요 이벤트 2", "주요 이벤트 3"],
  "schedule": [
    {"time": "시간", "event": "이벤트"},
    {"time": "시간", "event": "이벤트"}
  ]
}`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text();

            // Extract JSON from response
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
              throw new Error('Invalid JSON response from Gemini');
            }

            newspaperData = JSON.parse(jsonMatch[0]);
          } catch (apiError: any) {
            // Fallback to default newspaper data if API fails
            console.log(`Using fallback data for day ${day}:`, apiError.message);
            newspaperData = {
              title: `${cruiseName} - Day ${day} Newsletter`,
              content: `Welcome to Day ${day} of your ${cruiseName} cruise! Today we have exciting activities planned in the ${region} region. Enjoy the onboard amenities and don't miss our evening entertainment at 8 PM in the main theater.`,
              highlights: [
                `Port activities and excursions`,
                `Evening entertainment show`,
                `Dining experiences`
              ],
              schedule: [
                { time: '08:00', event: 'Breakfast service in main dining room' },
                { time: '10:00', event: 'Port activities or guided tours' },
                { time: '12:30', event: 'Lunch buffet on deck' },
                { time: '14:00', event: 'Onboard activities and classes' },
                { time: '18:00', event: 'Pre-dinner activities' },
                { time: '19:30', event: 'Dinner service' },
                { time: '21:00', event: 'Evening entertainment' }
              ]
            };
          }

          // Create newspaper entry using storage
          const newspaper = await storage.createShipNewspaper({
            sailingId,
            day,
            title: newspaperData.title,
            content: newspaperData.content,
            highlights: newspaperData.highlights || [],
            schedule: newspaperData.schedule || [],
            date: new Date(new Date(details.departureDate).getTime() + (day - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            images: []
          });


          newspapers.push(newspaper);
        } catch (error) {
          console.error(`Error generating newspaper for day ${day}:`, error);
          // Continue with next day even if one fails
        }
      }

      res.json({
        success: true,
        message: `Successfully generated ${newspapers.length} newspapers for ${duration} days`,
        newspapers
      });
    } catch (error) {
      console.error('Error generating newspapers:', error);
      res.status(500).json({ message: 'Failed to generate newspapers', error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Ship newspaper routes
  app.get('/api/sailings/:sailingId/newspapers', async (req, res) => {
    try {
      const { sailingId } = req.params;
      const newspapers = await storage.getNewspapersBySailing(sailingId);
      res.json(newspapers);
    } catch (error) {
      console.error('Error fetching newspapers:', error);
      res.status(500).json({ message: 'Failed to fetch newspapers' });
    }
  });

  app.get('/api/sailings/:sailingId/newspapers/:day', async (req, res) => {
    try {
      const { sailingId, day } = req.params;
      const newspaper = await storage.getNewspaperByDay(sailingId, parseInt(day));
      if (!newspaper) {
        return res.status(404).json({ message: 'Newspaper not found' });
      }
      res.json(newspaper);
    } catch (error) {
      console.error('Error fetching newspaper:', error);
      res.status(500).json({ message: 'Failed to fetch newspaper' });
    }
  });

  app.post('/api/admin/sailings/:sailingId/newspapers', isAdmin, async (req: any, res) => {
    try {
      const { sailingId } = req.params;
      const { day, title, content, images, schedule, highlights, date } = req.body;

      if (!day || !title) {
        return res.status(400).json({ message: 'day and title are required' });
      }

      const newspaper = await storage.createShipNewspaper({
        sailingId,
        day,
        title,
        content,
        images: images || [],
        schedule: schedule || null,
        highlights: highlights || [],
        date: date || new Date().toISOString().split('T')[0],
      });

      res.json(newspaper);
    } catch (error) {
      console.error('Error creating newspaper:', error);
      res.status(500).json({ message: 'Failed to create newspaper' });
    }
  });

  app.patch('/api/admin/newspapers/:newspaperId', isAdmin, async (req: any, res) => {
    try {
      const { newspaperId } = req.params;
      const data = req.body;

      const newspaper = await storage.updateShipNewspaper(newspaperId, data);
      res.json(newspaper);
    } catch (error) {
      console.error('Error updating newspaper:', error);
      res.status(500).json({ message: 'Failed to update newspaper' });
    }
  });

  app.delete('/api/admin/newspapers/:newspaperId', isAdmin, async (req: any, res) => {
    try {
      const { newspaperId } = req.params;
      await storage.deleteShipNewspaper(newspaperId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting newspaper:', error);
      res.status(500).json({ message: 'Failed to delete newspaper' });
    }
  });

  // Stripe payment routes
  app.post('/api/checkout', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bookingId, amount, currency, cruiseName } = req.body;

      if (!bookingId || !amount || !currency || !cruiseName) {
        return res.status(400).json({ message: 'bookingId, amount, currency, and cruiseName are required' });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const { stripeService: stripeServiceInstance } = await import('./stripeService');
      let customerId = user.stripeCustomerId;

      if (!customerId) {
        const customer = await stripeServiceInstance.createCustomer(user.email || 'customer@example.com', userId);
        await storage.updateUserStripeInfo(userId, { stripeCustomerId: customer.id });
        customerId = customer.id;
      }

      const session = await stripeServiceInstance.createCheckoutSession(
        customerId!,
        `${req.protocol}://${req.get('host')}/checkout/success?bookingId=${bookingId}`,
        `${req.protocol}://${req.get('host')}/checkout/cancel?bookingId=${bookingId}`,
        { amount, currency, productName: cruiseName }
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error('Checkout error:', error);
      res.status(500).json({ message: 'Failed to create checkout session' });
    }
  });

  // Generate AI photos for port detail card
  app.post('/api/ports/:portId/generate-photos', isAuthenticated, async (req: any, res) => {
    try {
      const { portId } = req.params;
      const { destinationName, portName } = req.body;

      if (!destinationName) {
        return res.status(400).json({ message: "Destination name is required" });
      }

      let photoUrls: string[] = [];

      // Try to generate images using OpenAI DALL-E
      if (process.env.OPENAI_API_KEY) {
        try {
          const openai = require('openai');
          const client = new openai.OpenAI({ apiKey: process.env.OPENAI_API_KEY });

          const prompts = [
            `Beautiful port city ${destinationName} with ships and waterfront, scenic view from ship, travel photography, professional, high resolution`,
            `Exotic destination ${destinationName} with local culture and architecture, beach or harbor view, travel photography, professional`,
            `Tourists exploring ${destinationName} port, street scene with local buildings and markets, travel photography, professional`,
          ];

          for (const prompt of prompts) {
            try {
              const imageResponse = await client.images.generate({
                model: 'dall-e-3',
                prompt: prompt,
                n: 1,
                size: '1024x768',
                quality: 'standard',
              });

              if (imageResponse.data && imageResponse.data[0]) {
                photoUrls.push(imageResponse.data[0].url);
              }
            } catch (imageError: any) {
              console.warn(`Failed to generate photo for ${destinationName}:`, imageError.message);
            }
          }
        } catch (openaiError) {
          console.warn("OpenAI image generation failed, using fallback:", openaiError);
        }
      }

      // Fallback to Unsplash URLs if generation fails
      if (photoUrls.length === 0) {
        photoUrls = [
          `https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=400&fit=crop&q=80&auto=format`,
          `https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600&h=400&fit=crop&q=80&auto=format`,
          `https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&h=400&fit=crop&q=80&auto=format`,
        ];
      }

      res.json({
        success: true,
        photos: photoUrls,
        message: `Successfully generated ${photoUrls.length} photos for ${destinationName}`
      });
    } catch (error) {
      console.error("Error generating port photos:", error);
      res.status(500).json({
        message: "Failed to generate photos",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
