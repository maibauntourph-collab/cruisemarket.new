import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";
import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import { storage } from "./storage";


// Helper to check if we are in Mock/Local mode
const isMockMode = !process.env.DATABASE_URL || !process.env.REPLIT_DOMAINS;

import createMemoryStore from "memorystore";

export function setupAuth(app: Express) {
  console.log("DEBUG: setupAuth called. isMockMode:", isMockMode);

  // Setup MemoryStore
  const MemoryStore = createMemoryStore(session);

  // Always setup session middleware
  console.log("DEBUG: Setting up express-session (secure: false for localhost)");
  app.use(session({
    cookie: {
      maxAge: 86400000,
      secure: false
    },
    store: new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    resave: false,
    saveUninitialized: false,
    secret: "replit-platform-secret"
  }));

  // Always maintain passport initialization
  app.use(passport.initialize());
  app.use(passport.session());

  passport.serializeUser((user, cb) => cb(null, user));
  passport.deserializeUser((user: any, cb) => cb(null, user));

  if (isMockMode) {
    console.log("Mock Auth/No-Auth mode enabled");
  }
}

export const isAuthenticated: RequestHandler = async (req: any, res, next) => {
  if (isMockMode) {
    // Auto-authenticate in Mock mode
    if (!req.isAuthenticated()) {
      const mockUser = {
        id: "user-1",
        username: "testuser",
        role: "admin",
        expires_at: Math.floor(Date.now() / 1000) + 3600
      };
      req.login(mockUser, (err: Error | null) => {
        if (err) {
          console.error("Mock auto-login failed:", err);
          return res.status(401).json({ message: "Unauthorized (Mock)" });
        }
        return next();
      });
    } else {
      return next();
    }
  } else {
    if (req.isAuthenticated()) {
      return next();
    }
    return res.status(401).json({ message: "Unauthorized" });
  }
};
