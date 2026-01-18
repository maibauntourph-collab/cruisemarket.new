import { readFile } from 'fs/promises';
import path from 'path';
import { createRequire } from 'module';
import * as officeParser from 'officeparser';

const require = createRequire(import.meta.url);
const pdfParseModule = require('pdf-parse');
const pdfParse = pdfParseModule.default || pdfParseModule;
const XLSX = require('xlsx');

export interface ParsedFileResult {
  text: string;
  fileName: string;
  fileType: 'pdf' | 'pptx' | 'excel';
}

export async function parsePDF(filePath: string): Promise<string> {
  try {
    console.log(`[PDF Parser] Reading file: ${filePath}`);
    const dataBuffer = await readFile(filePath);
    console.log(`[PDF Parser] File size: ${dataBuffer.length} bytes`);

    if (dataBuffer.length === 0) {
      throw new Error('PDF file is empty');
    }

    console.log(`[PDF Parser] Parsing PDF with pdf-parse...`);
    const data = await pdfParse(dataBuffer);

    console.log(`[PDF Parser] PDF Info:`, {
      pages: data.numpages,
      textLength: data.text?.length || 0,
      version: data.version,
      info: data.info
    });

    // Extract text from PDF
    let fullText = '';

    if (data.text && data.text.trim().length > 0) {
      fullText = data.text.trim();
      console.log(`[PDF Parser] Successfully extracted ${fullText.length} characters`);
    } else {
      console.warn(`[PDF Parser] No text extracted from PDF. This might be a scanned PDF or image-based PDF.`);
      throw new Error('PDF 파일에서 텍스트를 추출할 수 없습니다. 스캔된 PDF이거나 이미지 기반 PDF일 수 있습니다. PowerPoint 또는 Excel 형식으로 변환 후 다시 시도해주세요.');
    }

    // Validate extracted text
    if (fullText.length < 50) {
      console.warn(`[PDF Parser] Extracted text is too short (${fullText.length} chars). Might not contain useful data.`);
      throw new Error('PDF에서 추출된 텍스트가 너무 짧습니다. 파일이 손상되었거나 텍스트가 포함되어 있지 않을 수 있습니다.');
    }

    return fullText;
  } catch (error) {
    console.error('[PDF Parser] Error details:', error);

    if (error instanceof Error) {
      // Re-throw our custom errors
      if (error.message.includes('PDF')) {
        throw error;
      }
      // Wrap other errors with more context
      throw new Error(`PDF 파일 파싱 실패: ${error.message}`);
    }

    throw new Error('PDF 파일을 처리할 수 없습니다. 파일이 손상되었거나 지원되지 않는 형식일 수 있습니다.');
  }
}

/**
 * Parse PPTX file and extract text content using officeparser
 */
export async function parsePPTX(filePath: string): Promise<string> {
  try {
    const text = await officeParser.parseOfficeAsync(filePath, {
      newlineDelimiter: "\n",
      ignoreNotes: false,
    });
    return text;
  } catch (error) {
    console.error('Error parsing PPTX:', error);
    throw new Error('Failed to parse PPTX file');
  }
}

/**
 * Parse Excel file and extract data as text
 */
export async function parseExcel(filePath: string): Promise<string> {
  try {
    const buffer = await readFile(filePath);
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });

    let fullText = 'Excel Spreadsheet Data:\n';

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      fullText += `\n--- Sheet: ${sheetName} ---\n`;

      // Use sheet_to_csv to preserve layout and all text content better than sheet_to_json
      const csvData = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });

      if (csvData && csvData.trim().length > 0) {
        fullText += csvData;
      } else {
        // Fallback or empty sheet handling
        fullText += "(Empty Sheet)\n";
      }
      fullText += '\n';
    }

    return fullText || 'Unable to extract data from Excel file';
  } catch (error) {
    console.error('Error parsing Excel:', error);
    throw new Error('Failed to parse Excel file');
  }
}

/**
 * Main file parser that detects type and calls appropriate parser
 */
export async function parseFile(filePath: string, originalName: string): Promise<ParsedFileResult> {
  const ext = path.extname(originalName).toLowerCase();

  let text: string;
  let fileType: 'pdf' | 'pptx' | 'excel';

  if (ext === '.pdf') {
    text = await parsePDF(filePath);
    fileType = 'pdf';
  } else if (ext === '.pptx') {
    text = await parsePPTX(filePath);
    fileType = 'pptx';
  } else if (ext === '.xlsx' || ext === '.xls') {
    text = await parseExcel(filePath);
    fileType = 'excel';
  } else {
    throw new Error(`Unsupported file type: ${ext}`);
  }

  return {
    text,
    fileName: originalName,
    fileType
  };
}
