import OpenAI from 'openai';

let openai: OpenAI | null = null;

function getOpenAI() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) return null;
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

export interface ExtractedCruiseData {
  cruiseName: string;
  cruiseLine: string;
  shipName: string;
  region: string;
  departurePort: string;
  arrivalPort: string;
  startDate: string;
  endDate: string;
  nights: number;
  cruiseType: 'Ocean' | 'River';
  ports: Array<{
    day: number;
    portName: string;
    arrival: string;
    departure: string;
    description?: string;
    touristInfo?: string;
    userPhotos?: string[]; // Changed to array for consistency
  }>;
  basePrice: number;
  currency: string;
  description?: string;
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[]; // Added for Excel import
  guidelines?: string[]; // Added for '안내' sheet
  images?: string[]; // Added for image URLs (max 3)
  cabinCategories?: Array<{ // Added for Excel import
    name: string;
    code?: string;
    description?: string;
    basePrice?: number;
    maxOccupancy?: number;
    amenities?: string[];
  }>;
}

const EXTRACTION_PROMPT = `You are a cruise information extraction assistant. Your task is to analyze cruise brochure text (often from Excel sheets) and extract structured information.
The text may contain multiple sheets separated by "--- Sheet: [SheetName] ---".

Specific handling for sheet names:
1. "안내" Sheet: Extract 'description', 'inclusions', 'exclusions', and 'guidelines'.
   - 'guidelines' should contain general notices or important information not covered by inclusions/exclusions.
2. "1부", "2부", "3부" Sheets: These contain the itinerary ports. Combine them chronologically to form the 'ports' array.
   - Extract 'day', 'portName', 'arrival', 'departure', and 'activities' if available.
   - Look for image URLs (starting with http:// or https://) in the row and extract them into the 'userPhotos' array for that port.

Extract the following information from the text and return it as a JSON object:

{
  "cruiseName": "Name of the cruise itinerary",
  "cruiseLine": "Name of the cruise line company (e.g., Royal Caribbean, MSC, Costa)",
  "shipName": "Name of the ship",
  "region": "Geographic region (e.g., Mediterranean, Caribbean, Alaska, Asia)",
  "departurePort": "Port where cruise departs from",
  "arrivalPort": "Port where cruise arrives (often same as departure)",
  "startDate": "Departure date in YYYY-MM-DD format",
  "endDate": "Return date in YYYY-MM-DD format",
  "nights": "Number of nights as integer",
  "cruiseType": "Either 'Ocean' or 'River'",
  "ports": [
    {
      "day": 1,
      "portName": "Port or city name",
      "arrival": "Arrival time (HH:MM or empty string)",
      "departure": "Departure time (HH:MM or empty string)",
      "description": "Detailed activities or schedule description for this day",
      "touristInfo": "Tourist information or sightseeing spots (optional)",
      "userPhotos": ["URL of the image for this port/day"]
    }
  ],
  "basePrice": "Starting price as number (without currency symbols)",
  "currency": "Currency code (USD, KRW, EUR, etc.)",
  "description": "Brief description of the cruise",
  "highlights": ["Key highlight 1", "Key highlight 2"],
  "inclusions": ["What's included 1", "What's included 2"],
  "exclusions": ["What's excluded 1", "What's excluded 2"],
  "guidelines": ["Guideline 1", "Guideline 2"],
  "images": ["Image URL 1", "Image URL 2", "Image URL 3"]
}

Important guidelines:
- If information is not found in the text, use reasonable defaults or empty strings
- For dates, convert to YYYY-MM-DD format
- For prices, extract only the numeric value
- For ports array, include all stops in chronological order from "1부", "2부", "3부" sheets.
- For images array, extract any image URLs found in ANY sheet (maximum 3)
- If image URLs contain "image.hanatour.com" or similar domains, include them
- Ensure all fields are present in the response
- Return ONLY valid JSON, no additional text

Analyze the following cruise brochure text:`;

export async function extractCruiseData(text: string): Promise<ExtractedCruiseData> {
  const apiKey = process.env.OPENAI_API_KEY;
  console.log(`[DEBUG] Loading API Key in aiExtractor. CWD: ${process.cwd()}`);
  console.log(`[DEBUG] API Key present: ${!!apiKey}, Length: ${apiKey?.length}, Starts with: ${apiKey?.substring(0, 7)}`);

  // if (!apiKey || apiKey === 'maibaum') {
  //   throw new Error("OpenAI API key is missing or invalid. Please check your .env file.");
  // }

  try {
    const ai = getOpenAI();
    if (!ai) {
      console.warn("OpenAI API key missing. Returning mock data.");
      // Return mock data for Mock Mode
      return {
        cruiseName: "Mock Cruise (No AI)",
        cruiseLine: "Mock Line",
        shipName: "Mock Ship",
        region: "nowhere",
        departurePort: "nowhere",
        arrivalPort: "nowhere",
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        nights: 7,
        cruiseType: 'Ocean',
        ports: [],
        basePrice: 999,
        currency: 'USD'
      };
    }

    const response = await ai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a helpful assistant that extracts structured cruise information from unstructured text (specifically Excel/CSV dumps). 
Always respond with valid JSON only. Do not wrap the JSON in markdown code blocks.

[Data Example for Context]
Input text usually looks like this:
--- Sheet: 안내 ---
[기본 정보]
크루즈명,Best Cruise Ever
...
--- Sheet: 1부 ---
Day,Port Name,Arrival,Departure,Activity
1,Miami,,18:00,Boarding
2,Nassau,08:00,17:00,Tour

You must parse this chronological CSV data into the "ports" array.`
        },
        {
          role: 'user',
          content: `${EXTRACTION_PROMPT}\n\n[START OF EXCEL DATA]\n${text.slice(0, 100000)}\n[END OF EXCEL DATA]`
        }
      ],
      temperature: 0.1, // Lower temperature for more deterministic JSON
      response_format: { type: 'json_object' }
    });

    let content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Safety: Remove markdown code blocks if present (even with json_object mode, sometimes they appear)
    content = content.replace(/^```json\s*/, '').replace(/\s*```$/, '');

    console.log(`[DEBUG] AI Raw Response Preview: ${content.substring(0, 200)}...`);

    const extractedData = JSON.parse(content) as ExtractedCruiseData;

    // Validation: Check for minimal required data
    if (!extractedData.ports || extractedData.ports.length === 0) {
      console.warn('[AI Extractor Warning] No ports extracted. The AI might have failed to parse the itinerary.');
    }
    if (!extractedData.cruiseName) {
      console.warn('[AI Extractor Warning] No cruise name extracted.');
      extractedData.cruiseName = "AI 추출 실패 (이름 없음)";
    }

    console.log(`[DEBUG] Extracted ${extractedData.ports?.length || 0} ports from Excel text.`);

    return extractedData;
  } catch (error) {
    console.error('Error extracting cruise data with AI:', error);
    // Return safe fallback instead of throwing, so UI shows something
    return {
      cruiseName: `AI 추출 오류: ${error instanceof Error ? error.message : 'Unknown'}`,
      cruiseLine: "",
      shipName: "",
      region: "",
      departurePort: "",
      arrivalPort: "",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      nights: 0,
      cruiseType: 'Ocean',
      ports: [],
      basePrice: 0,
      currency: 'USD',
      description: "AI 데이터 추출 중 오류가 발생했습니다. 잠시 후 다시 시도하거나 수동으로 입력해주세요."
    };
    throw new Error('Failed to extract cruise data using AI');
  }
}
