import type { RequestHandler } from "express";

// Helper to check if we are in Mock/Local mode
const isMockMode = !process.env.DATABASE_URL || !process.env.REPLIT_DOMAINS;

export const isAdmin: RequestHandler = async (req: any, res, next) => {
  try {
    // In Mock mode, automatically grant admin access
    if (isMockMode) {
      console.log("Mock mode: Auto-granting admin access");
      return next();
    }

    // Check for admin session
    if (req.session?.adminAuth?.isAdmin) {
      return next();
    }

    return res.status(401).json({ message: "Admin authentication required" });
  } catch (error) {
    console.error("Admin auth error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};