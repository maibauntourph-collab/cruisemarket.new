// 1. External libs
import * as XLSX from 'xlsx';
console.log("XLSX imported");
import PptxGenJS from 'pptxgenjs';
console.log("PptxGenJS imported");
import { GoogleGenerativeAI } from "@google/generative-ai";
console.log("GoogleAI imported");

// 2. Shared
import * as schema from "@shared/schema";
console.log("Schema imported");

// 3. Server internal modules
import { db } from "./server/db";
console.log("DB imported");

import { storage } from "./server/storage";
console.log("Storage imported");

import { upload } from "./server/cruiseImport";
console.log("CruiseImport imported");

import { setupAuth } from "./server/replitAuth";
console.log("replitAuth imported");

import { isAdmin } from "./server/adminAuth";
console.log("adminAuth imported");

import { registerRoutes } from "./server/routes";
console.log("Routes imported");
console.log("Ref check:", registerRoutes);
