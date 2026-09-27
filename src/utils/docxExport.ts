import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from "docx";
import { WordDocumentData } from "../types";

export async function generateDocxBlob(docData: WordDocumentData, summary?: string): Promise<Blob> {
  const children: Paragraph[] = [];

  // Title
  children.push(
    new Paragraph({
      text: docData.title || "Converted OCR Document",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.LEFT,
      spacing: { after: 200 },
    })
  );

  // Executive Summary if available
  if (summary) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: "EXECUTIVE SUMMARY",
            bold: true,
            size: 20,
            color: "555555",
          }),
        ],
        spacing: { before: 100, after: 100 },
      })
    );
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: summary,
            italics: true,
            size: 22,
          }),
        ],
        spacing: { after: 240 },
      })
    );
  }

  // Sections
  for (const section of docData.sections || []) {
    if (section.heading) {
      children.push(
        new Paragraph({
          text: section.heading,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
    }

    // Paragraphs
    for (const p of section.paragraphs || []) {
      if (p.trim()) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: p,
                size: 22,
              }),
            ],
            spacing: { after: 140 },
          })
        );
      }
    }

    // Bullets
    for (const b of section.bullets || []) {
      if (b.trim()) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: b,
                size: 22,
              }),
            ],
            bullet: { level: 0 },
            spacing: { after: 80 },
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
