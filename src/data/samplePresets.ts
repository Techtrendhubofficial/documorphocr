import { ConvertedDocument } from "../types";

export interface SamplePreset {
  id: string;
  name: string;
  category: ConvertedDocument["category"];
  badge: string;
  description: string;
  textInput: string;
  previewColor: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "sample-receipt",
    name: "Apex Hardware Store Receipt & Tax Invoice",
    category: "Invoices & Receipts",
    badge: "Tax Invoice",
    description: "Itemized purchase receipt with item quantities, unit prices, tax, and total.",
    previewColor: "from-amber-500/10 to-orange-500/10 border-amber-200",
    textInput: `APEX WORKSPACE HARDWARE & TECH SUPPLIES
Invoice No: INV-2026-8891
Date: September 12, 2026
Customer: Global Tech Innovations Inc.
Tax ID: US-89921402

ITEMIZED CHARGES:
Item Description         Qty   Unit Price   Total ($)
Ultra-Wide 4K Monitor    2     429.00       858.00
Ergonomic Mesh Chair     3     249.50       748.50
USB-C Thunderbolt Dock   4     129.00       516.00
Mechanical Keyboard      4      89.00       356.00
Braided Cable Pack      10      14.99       149.90

Subtotal: $2,628.40
Sales Tax (8.25%): $216.84
Shipping & Delivery: $45.00
TOTAL DUE: $2,890.24

Payment Method: Corporate Visa ending in 4109
Status: PAID IN FULL
Thank you for your business! All items carry a 2-year enterprise warranty.`,
  },
  {
    id: "sample-worksheet",
    name: "Q3 Departmental Budget & Variance Sheet",
    category: "Financial Worksheets",
    badge: "Financial Sheet",
    description: "Structured quarterly budget data with projected vs actual expenses and variances.",
    previewColor: "from-emerald-500/10 to-teal-500/10 border-emerald-200",
    textInput: `DEPARTMENTAL FINANCIAL PERFORMANCE REPORT - Q3 2026
Division: Cloud Infrastructure & AI Research

Quarterly Expense Breakdown Table:
Department           Allocated Budget   Actual Spend   Variance ($)   Burn Rate (%)
Engineering Core     $450,000           $428,500       +$21,500       95.2%
Cloud Compute/GPU    $620,000           $645,200       -$25,200      104.1%
Product & UX Design  $180,000           $168,000       +$12,000       93.3%
Security & DevOps    $210,000           $198,400       +$11,600       94.5%
Quality Assurance    $140,000           $135,100       +$4,900        96.5%
Data Analytics       $200,000           $191,800       +$8,200        95.9%

Totals:
Total Allocated: $1,800,000
Total Actual: $1,767,000
Net Variance: +$33,000 (Favorable)
Target Met: YES (Under budget by 1.83%)`,
  },
  {
    id: "sample-meeting-word",
    name: "Executive Strategy Meeting Minutes & Action Items",
    category: "Meeting Notes & Memos",
    badge: "Executive Memo",
    description: "Meeting agenda, key discussions, roadmap decisions, and assigned action items.",
    previewColor: "from-blue-500/10 to-indigo-500/10 border-blue-200",
    textInput: `EXECUTIVE PRODUCT STEERING COMMITTEE
Date: September 10, 2026
Attendees: Sarah Lin (VP Engineering), Marcus Vance (Head of Product), Elena Rostova (Lead Architect), David Kross (CFO)

1. OBJECTIVES AND OVERVIEW
The committee convened to evaluate the enterprise rollout of the automated document conversion pipeline and cloud synchronization engine. Key goals are reducing manual transcription time by 80% and ensuring automated compliance categorization.

2. CORE DECISIONS
- Approved multi-format export pipeline supporting high-fidelity Picture cards, Excel-ready Worksheets, and editable Word documents.
- Mandated real-time cloud storage sync with Google Drive and encrypted cloud vaults for all converted files.
- Integrated automated document sorting rules to prevent document sprawl and auto-tag incoming invoices and agreements.

3. ACTION ITEMS & OWNERSHIP
- Architecture Review: Elena Rostova to finalize schema definitions by September 18.
- Security Audit: Marcus Vance to coordinate SOC2 compliance validation by September 25.
- Budget Reallocation: David Kross approved $45,000 for additional cloud compute capacity.
- User Testing: Sarah Lin to pilot internal deployment across 250 enterprise staff members.

Next scheduled review: October 1, 2026 at 10:00 AM PST.`,
  },
  {
    id: "sample-engine-parts",
    name: "Renault Fluence 2.0 vs Nissan Sylphy Engine Parts Comparison",
    category: "Financial Worksheets",
    badge: "Parts Table",
    description: "Automotive engine parts comparison chart with OEM part numbers and compatibility notes.",
    previewColor: "from-blue-500/10 to-cyan-500/10 border-blue-200",
    textInput: `RENAULT FLUENCE 2014 2.0 - ENGINE M4R vs NISSAN SYLPHY 2.0 G11 - MR20 ENGINE PARTS

ENGINE PART NAME\tRENAULT NO 1\tRENAULT NO 2\tNISSAN SYLPHY NO\tNOTE
Oil Filter\t152089F60A\t152089F60A\t15208-9F60A\tSylphy 2.0 G11 100% SAME
Air Filter\t1654600Q2A\t1654600Q2A\t16546-ET00A\tSylphy 2.0 G11 100% SAME
Cabin Filter\t272775340R\t272775340R\t27277-EN000\tSylphy 2.0 100% SAME
Spark Plug x4\t22401-JA01B\t22401-JA01B\t22401-JA01B\tSylphy 2.0 G11 100% SAME
Ignition Coil\t22448-JA00A\t22448-JA00C\t22448-JA00C\tSylphy 2.0 100% SAME
Drive Belt\t11720-ET00A\t11720-ET00A\t11720-ET00A\tSylphy 2.0 100% SAME
Water Pump\t21010-ET000\t21010-ET000\t21010-ET000\tSylphy 2.0 100% SAME
Thermostat\t21200-ET000\t21200-ET000\t21200-ET000\tSylphy 100% SAME
Crank Sensor\t23731-ET000\t23731-ET000\t23731-ET000\tSylphy 100% SAME
Cam Sensor\t23731-JA00A\t23731-JA00A\t23731-JA00A\tSylphy 100% SAME
Engine Mounting RH\t11210-3SB0A\t11210-3SB0B\t11210-ET000\tSylphy 2.0 90% SAME
Engine Mounting LH\t11220-3SB0A\t11220-3SB0B\t11220-ET000\tSylphy 2.0 90% SAME`,
  },
  {
    id: "sample-manifesto",
    name: "Creative Engineering & Craft Manifesto",
    category: "Visual & Quotes",
    badge: "Visual Card",
    description: "Inspiring design manifesto and principles ideal for picture format conversion.",
    previewColor: "from-purple-500/10 to-pink-500/10 border-purple-200",
    textInput: `"Simplicity is about subtracting the obvious and adding the meaningful."
Document Architecture Principle #7

Great software does not overwhelm with unnecessary knobs and cluttered screens.
It observes, understands, and silently transforms chaotic physical information into clean, actionable structures.
When OCR converts handwritten notes and scanned receipts into structured spreadsheets, clear documents, and visual presentation cards, it bridges human thought and digital clarity.

Craft every detail with intentional typography, mathematical spacing, and zero clutter.
Automate the organization so creators can focus on innovation.
— Studio Architecture Team, Autumn 2026`,
  },
];
