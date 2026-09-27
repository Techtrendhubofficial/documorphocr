export type DocumentCategory =
  | "Invoices & Receipts"
  | "Financial Worksheets"
  | "Contracts & Legal"
  | "Academic & Research"
  | "Meeting Notes & Memos"
  | "Forms & Records"
  | "Visual & Quotes"
  | "General Documents";

export type OutputFormat = "picture" | "worksheet" | "word";

export interface WorksheetData {
  sheetName: string;
  headers: string[];
  rows: string[][];
}

export interface WordDocumentSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface WordDocumentData {
  title: string;
  sections: WordDocumentSection[];
  formattedMarkdown?: string;
}

export interface PictureCardData {
  headline: string;
  subtitle: string;
  bodySnippet: string;
  badge: string;
  quoteAuthor?: string;
  accentColor?: string;
}

export interface ConvertedDocument {
  id: string;
  name: string;
  category: DocumentCategory;
  tags: string[];
  suggestedFolder: string;
  folderPath: string;
  confidence: number;
  language: string;
  summary: string;
  extractedRawText: string;
  worksheet: WorksheetData;
  wordDocument: WordDocumentData;
  pictureCard: PictureCardData;
  inputImagePreview?: string;
  createdAt: string;
  lastSyncedAt?: string;
  cloudSynced: boolean;
  cloudProvider: "Google Drive" | "AWS S3" | "Dropbox" | "Cloud Vault";
  cloudFileId?: string;
  fileSize: number;
  sortPriority: number; // 1: High, 2: Medium, 3: Standard
}

export interface CloudStorageStats {
  usedBytes: number;
  totalCapacityBytes: number;
  fileCount: number;
  lastSyncTime: string;
  provider: string;
}

export interface PictureCardStyle {
  template: "editorial" | "slate" | "warm" | "receipt" | "notion" | "vibrant";
  aspectRatio: "1:1" | "4:5" | "16:9" | "9:16";
  fontSize: "sm" | "base" | "lg" | "xl";
  align: "left" | "center";
  showWatermark: boolean;
  watermarkText: string;
  customColor?: string;
}
