export interface WorksheetData {
  sheetName: string;
  headers: string[];
  rows: string[][];
}

export interface WordSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface WordDocumentData {
  title: string;
  sections: WordSection[];
}

/** One rendered page (image or PDF page) ready to be sent to OCR. */
export interface PageImage {
  base64: string;
  mimeType: string;
}

/** Result of OCR on a single page. */
export interface PageOcrResult {
  page: number;
  title: string;
  rawText: string;
  worksheet: WorksheetData;
  wordDocument: WordDocumentData;
}

/** Final merged result shown to the user. */
export interface OcrResult {
  title: string;
  fileName: string;
  language: string;
  confidence: number;
  pageCount: number;
  rawText: string;
  worksheet: WorksheetData;
  wordDocument: WordDocumentData;
  failedPages: number[];
}
