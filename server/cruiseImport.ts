import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { createRequire } from 'module';
import { parseFile } from './fileParser';
import { extractCruiseData, type ExtractedCruiseData } from './aiExtractor';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = 'uploads/cruise-source-files';
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error as Error, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allow all files as requested by user
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 200 * 1024 * 1024 // 200MB limit
  }
});

/**
 * Process uploaded cruise file: parse and extract structured data using AI
 * For PDF and PPTX files only
 */
export async function processCruiseFile(filePath: string, originalName: string): Promise<ExtractedCruiseData> {
  try {
    // Step 1: Parse file to extract text
    console.log(`[${new Date().toISOString()}] Starting file parse for: ${filePath}`);
    const parsedResult = await parseFile(filePath, originalName);
    console.log(`[${new Date().toISOString()}] Extracted ${parsedResult.text.length} characters from ${parsedResult.fileType} file`);

    // Step 2: Use AI to extract structured data
    console.log(`[${new Date().toISOString()}] Starting AI extraction...`);
    const extractedData = await extractCruiseData(parsedResult.text);
    console.log(`[${new Date().toISOString()}] Successfully extracted cruise data:`, extractedData.cruiseName);

    return extractedData;
  } catch (error) {
    console.error('Error processing cruise file:', error);
    throw error;
  } finally {
    // Clean up uploaded file
    try {
      await fs.unlink(filePath);
      console.log('Cleaned up uploaded file:', filePath);
    } catch (cleanupError) {
      console.error('Error cleaning up file:', cleanupError);
    }
  }
}

/**
 * Process Excel file directly without AI - extracts structured data from template format
 */
export async function processExcelFile(filePath: string, originalName: string): Promise<ExtractedCruiseData> {
  try {
    const fileBuffer = await fs.readFile(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });

    console.log('Processing Excel file directly:', originalName);
    console.log('Available sheets:', workbook.SheetNames);

    // Try to find the main data sheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(sheet);

    if (jsonData.length === 0) {
      throw new Error('Excel 파일에 데이터가 없습니다. 템플릿 양식에 맞게 데이터를 입력해주세요.');
    }

    // Extract first row as cruise data (template format)
    const firstRow: any = jsonData[0];

    // Map Excel columns to cruise data structure
    // Flexible column name matching (Korean/English)
    const extractedData: ExtractedCruiseData = {
      cruiseName: firstRow['크루즈명'] || firstRow['name'] || firstRow['Name'] || firstRow['상품명'] || '새 크루즈',
      cruiseLine: firstRow['선사'] || firstRow['cruiseLine'] || firstRow['CruiseLine'] || firstRow['크루즈라인'] || '',
      shipName: firstRow['선박명'] || firstRow['shipName'] || firstRow['ShipName'] || firstRow['배이름'] || '',
      region: firstRow['지역'] || firstRow['region'] || firstRow['Region'] || '',
      cruiseType: (firstRow['크루즈타입'] || firstRow['cruiseType'] || firstRow['CruiseType'] || 'Ocean') as 'Ocean' | 'River',
      nights: parseInt(firstRow['박수'] || firstRow['duration'] || firstRow['Duration'] || firstRow['기간'] || '7') || 7,
      departurePort: firstRow['출발항'] || firstRow['departurePort'] || firstRow['DeparturePort'] || '',
      arrivalPort: firstRow['도착항'] || firstRow['arrivalPort'] || firstRow['ArrivalPort'] || '',
      startDate: firstRow['출발일'] || firstRow['departureDate'] || firstRow['DepartureDate'] || '',
      endDate: firstRow['귀항일'] || firstRow['returnDate'] || firstRow['ReturnDate'] || '',
      basePrice: parseFloat(firstRow['기본가'] || firstRow['basePrice'] || firstRow['BasePrice'] || firstRow['가격'] || '0') || 0,
      currency: firstRow['통화'] || firstRow['currency'] || firstRow['Currency'] || 'KRW',
      description: firstRow['설명'] || firstRow['description'] || firstRow['Description'] || '',
      highlights: [],
      inclusions: [],
      exclusions: [],
      ports: [],
      cabinCategories: []
    };

    // Parse highlights if available
    if (firstRow['하이라이트'] || firstRow['highlights']) {
      const highlightsStr = firstRow['하이라이트'] || firstRow['highlights'] || '';
      extractedData.highlights = highlightsStr.split(',').map((h: string) => h.trim()).filter((h: string) => h);
    }

    // Parse inclusions if available
    if (firstRow['포함사항'] || firstRow['inclusions']) {
      const inclusionsStr = firstRow['포함사항'] || firstRow['inclusions'] || '';
      extractedData.inclusions = inclusionsStr.split(',').map((i: string) => i.trim()).filter((i: string) => i);
    }

    // Parse exclusions if available
    if (firstRow['불포함사항'] || firstRow['exclusions']) {
      const exclusionsStr = firstRow['불포함사항'] || firstRow['exclusions'] || '';
      extractedData.exclusions = exclusionsStr.split(',').map((e: string) => e.trim()).filter((e: string) => e);
    }

    // Parse images if available (max 3)
    const images: string[] = [];
    for (let i = 1; i <= 3; i++) {
      const imageUrl = firstRow[`이미지${i}`] || firstRow[`image${i}`] || firstRow[`Image${i}`] || '';
      if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim()) {
        images.push(imageUrl.trim());
      }
    }
    if (images.length > 0) {
      extractedData.images = images;
    }

    // Check for itinerary sheet or data
    if (workbook.SheetNames.includes('일정') || workbook.SheetNames.includes('Itinerary')) {
      const itinerarySheetName = workbook.SheetNames.includes('일정') ? '일정' : 'Itinerary';
      const itinerarySheet = workbook.Sheets[itinerarySheetName];
      const itineraryData = XLSX.utils.sheet_to_json(itinerarySheet);

      extractedData.ports = itineraryData.map((row: any, idx: number) => ({
        day: parseInt(row['일차'] || row['day'] || row['Day'] || (idx + 1)) || (idx + 1),
        portName: row['기항지'] || row['port'] || row['Port'] || '',
        arrival: row['도착'] || row['arrival'] || row['Arrival'] || '',
        departure: row['출발'] || row['departure'] || row['Departure'] || '',
        description: row['설명'] || row['description'] || row['Description'] || ''
      }));
    }

    // Check for cabin categories sheet or data
    if (workbook.SheetNames.includes('객실') || workbook.SheetNames.includes('Cabins')) {
      const cabinSheetName = workbook.SheetNames.includes('객실') ? '객실' : 'Cabins';
      const cabinSheet = workbook.Sheets[cabinSheetName];
      const cabinData = XLSX.utils.sheet_to_json(cabinSheet);

      extractedData.cabinCategories = cabinData.map((row: any) => ({
        name: row['객실명'] || row['name'] || row['Name'] || row['카테고리'] || '',
        code: row['코드'] || row['code'] || row['Code'] || '',
        description: row['설명'] || row['description'] || row['Description'] || '',
        basePrice: parseFloat(row['가격'] || row['basePrice'] || row['BasePrice'] || '0') || 0,
        maxOccupancy: parseInt(row['최대인원'] || row['maxOccupancy'] || row['MaxOccupancy'] || '2') || 2,
        amenities: (row['편의시설'] || row['amenities'] || '').split(',').map((a: string) => a.trim()).filter((a: string) => a)
      }));
    }

    console.log('Successfully extracted cruise data from Excel:', extractedData.cruiseName);

    return extractedData;
  } catch (error) {
    console.error('Error processing Excel file:', error);
    throw error;
  } finally {
    // Clean up uploaded file
    try {
      await fs.unlink(filePath);
      console.log('Cleaned up uploaded file:', filePath);
    } catch (cleanupError) {
      console.error('Error cleaning up file:', cleanupError);
    }
  }
}

/**
 * Check if file is an Excel file
 */
export function isExcelFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ext === '.xlsx' || ext === '.xls';
}
