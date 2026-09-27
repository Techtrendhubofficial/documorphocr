import React, { useState } from "react";
import {
  Download,
  FileText,
  Copy,
  Check,
  Cloud,
  Plus,
  Trash2,
  Printer,
  Sparkles,
} from "lucide-react";
import { WordDocumentData, ConvertedDocument, WordDocumentSection } from "../../types";
import { generateDocxBlob, downloadBlob } from "../../utils/docxExport";

interface WordConverterProps {
  document: ConvertedDocument;
  onUpdateWordDoc: (data: WordDocumentData) => void;
  onSaveToCloud: (format: "word", customName?: string) => void;
  isSavingCloud: boolean;
}

export const WordConverter: React.FC<WordConverterProps> = ({
  document: doc,
  onUpdateWordDoc,
  onSaveToCloud,
  isSavingCloud,
}) => {
  const [copied, setCopied] = useState(false);
  const [isGeneratingDocx, setIsGeneratingDocx] = useState(false);

  const wordData = doc.wordDocument || {
    title: doc.name || "Converted Word Document",
    sections: [
      {
        heading: "1. Document Overview",
        paragraphs: [doc.summary || doc.extractedRawText.slice(0, 300)],
        bullets: ["Key extract point 1", "Key extract point 2"],
      },
    ],
  };

  const handleTitleChange = (title: string) => {
    onUpdateWordDoc({ ...wordData, title });
  };

  const handleSectionHeadingChange = (sectionIdx: number, heading: string) => {
    const newSections = wordData.sections.map((sec, idx) =>
      idx === sectionIdx ? { ...sec, heading } : sec
    );
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleParagraphChange = (sectionIdx: number, pIdx: number, text: string) => {
    const newSections = wordData.sections.map((sec, idx) => {
      if (idx === sectionIdx) {
        const newP = [...sec.paragraphs];
        newP[pIdx] = text;
        return { ...sec, paragraphs: newP };
      }
      return sec;
    });
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleBulletChange = (sectionIdx: number, bIdx: number, text: string) => {
    const newSections = wordData.sections.map((sec, idx) => {
      if (idx === sectionIdx) {
        const newB = [...(sec.bullets || [])];
        newB[bIdx] = text;
        return { ...sec, bullets: newB };
      }
      return sec;
    });
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleAddParagraph = (sectionIdx: number) => {
    const newSections = wordData.sections.map((sec, idx) => {
      if (idx === sectionIdx) {
        return { ...sec, paragraphs: [...sec.paragraphs, ""] };
      }
      return sec;
    });
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleAddBullet = (sectionIdx: number) => {
    const newSections = wordData.sections.map((sec, idx) => {
      if (idx === sectionIdx) {
        return { ...sec, bullets: [...(sec.bullets || []), ""] };
      }
      return sec;
    });
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleAddSection = () => {
    const newSec: WordDocumentSection = {
      heading: `Section ${wordData.sections.length + 1}`,
      paragraphs: [""],
      bullets: [],
    };
    onUpdateWordDoc({ ...wordData, sections: [...wordData.sections, newSec] });
  };

  const handleDeleteSection = (sectionIdx: number) => {
    const newSections = wordData.sections.filter((_, idx) => idx !== sectionIdx);
    onUpdateWordDoc({ ...wordData, sections: newSections });
  };

  const handleDownloadDocx = async () => {
    try {
      setIsGeneratingDocx(true);
      const blob = await generateDocxBlob(wordData, doc.summary);
      const filename = `${(wordData.title || doc.name).replace(/\s+/g, "_")}.docx`;
      downloadBlob(blob, filename);
    } catch (err) {
      console.error("Failed to generate DOCX:", err);
      alert("Could not generate Word document. Please try again.");
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  const handleDownloadMarkdown = () => {
    let md = `# ${wordData.title}\n\n`;
    if (doc.summary) {
      md += `> **Executive Summary:** ${doc.summary}\n\n`;
    }
    for (const sec of wordData.sections) {
      if (sec.heading) md += `## ${sec.heading}\n\n`;
      for (const p of sec.paragraphs) {
        if (p.trim()) md += `${p}\n\n`;
      }
      for (const b of sec.bullets || []) {
        if (b.trim()) md += `- ${b}\n`;
      }
      if (sec.bullets?.length) md += `\n`;
    }

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    downloadBlob(blob, `${(wordData.title || doc.name).replace(/\s+/g, "_")}.md`);
  };

  const handleCopyMarkdown = () => {
    let md = `# ${wordData.title}\n\n`;
    for (const sec of wordData.sections) {
      if (sec.heading) md += `## ${sec.heading}\n\n`;
      for (const p of sec.paragraphs) {
        if (p.trim()) md += `${p}\n\n`;
      }
      for (const b of sec.bullets || []) {
        if (b.trim()) md += `- ${b}\n`;
      }
      if (sec.bullets?.length) md += `\n`;
    }
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Word Document Converter (.DOCX)
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800">
                {wordData.sections.length} Formatted Sections
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Generates genuine Microsoft Word (.docx) documents with typography hierarchy, headings, and lists.
            </p>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="download-docx-btn"
            onClick={handleDownloadDocx}
            disabled={isGeneratingDocx}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-all disabled:opacity-50"
            title="下载微软 Word (.docx) 格式文档到电脑或手机"
          >
            <Download className="w-4 h-4" />
            <span>{isGeneratingDocx ? "正在生成 Word..." : "📥 下载 Word 文档 (.docx)"}</span>
          </button>

          <button
            onClick={handleDownloadMarkdown}
            className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            title="下载 Markdown (.md) 纯文本格式"
          >
            <Download className="w-4 h-4" />
            <span>📥 下载 .MD 文件</span>
          </button>

          <button
            onClick={handleCopyMarkdown}
            className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            title="一键复制全部文本内容"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "已复制到剪贴板!" : "复制全文"}</span>
          </button>

          <button
            onClick={() => onSaveToCloud("word")}
            disabled={isSavingCloud}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Cloud className="w-4 h-4" />
            <span>{isSavingCloud ? "同步中..." : "保存到云盘"}</span>
          </button>
        </div>
      </div>

      {/* Document Page View (Styled Word Page Container) */}
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-300 shadow-md p-8 md:p-12 space-y-8">
        {/* Document Header Metadata Bar */}
        <div className="pb-6 border-b border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center space-x-3">
            <span className="font-semibold text-slate-700">{doc.category}</span>
            <span>•</span>
            <span>Language: {doc.language || "English"}</span>
            <span>•</span>
            <span>Confidence: {doc.confidence || 98}%</span>
          </div>
          <div className="flex items-center space-x-2">
            {doc.tags?.map((tag) => (
              <span key={tag} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Title Input */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Document Title
          </label>
          <input
            type="text"
            value={wordData.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full text-2xl md:text-3xl font-bold text-slate-900 border-b border-slate-200 pb-2 focus:outline-none focus:border-blue-500 font-serif"
          />
        </div>

        {/* Executive Summary Callout */}
        {doc.summary && (
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs leading-relaxed text-blue-950">
            <span className="font-bold uppercase tracking-wider text-[10px] text-blue-700 block mb-1">
              Executive Summary
            </span>
            {doc.summary}
          </div>
        )}

        {/* Document Sections */}
        <div className="space-y-8">
          {wordData.sections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-3 p-4 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/30 transition-all">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={section.heading}
                  onChange={(e) => handleSectionHeadingChange(sIdx, e.target.value)}
                  placeholder="Section Heading..."
                  className="font-bold text-lg text-slate-800 bg-transparent w-full focus:outline-none focus:bg-white rounded px-2 py-1"
                />
                {wordData.sections.length > 1 && (
                  <button
                    onClick={() => handleDeleteSection(sIdx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                    title="Delete section"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Paragraphs */}
              <div className="space-y-2">
                {section.paragraphs.map((p, pIdx) => (
                  <textarea
                    key={pIdx}
                    rows={2}
                    value={p}
                    onChange={(e) => handleParagraphChange(sIdx, pIdx, e.target.value)}
                    placeholder="Enter paragraph text..."
                    className="w-full text-xs text-slate-700 leading-relaxed p-2.5 rounded-lg border border-slate-200/80 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                ))}
                <button
                  onClick={() => handleAddParagraph(sIdx)}
                  className="text-[11px] text-blue-600 hover:text-blue-800 font-medium flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Paragraph</span>
                </button>
              </div>

              {/* Bullets */}
              {(section.bullets || []).length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200/60">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">Bullet Points:</span>
                  {(section.bullets || []).map((b, bIdx) => (
                    <div key={bIdx} className="flex items-center space-x-2">
                      <span className="text-slate-400">•</span>
                      <input
                        type="text"
                        value={b}
                        onChange={(e) => handleBulletChange(sIdx, bIdx, e.target.value)}
                        placeholder="Bullet point..."
                        className="flex-1 text-xs text-slate-700 p-1.5 rounded border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={() => handleAddBullet(sIdx)}
                  className="text-[11px] text-slate-600 hover:text-slate-900 font-medium flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Bullet Point</span>
                </button>
              </div>
            </div>
          ))}

          <button
            onClick={handleAddSection}
            className="w-full py-3 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 text-xs font-semibold text-slate-600 hover:text-blue-700 flex items-center justify-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Document Section</span>
          </button>
        </div>
      </div>
    </div>
  );
};
