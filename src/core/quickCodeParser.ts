import { classifyFdiTooth, countSurfaces } from './dentalUtils';

export interface QuickCodeHit {
  code: string;
  tooth?: string;
  surfaces?: string;
  units?: string;
  lab?: boolean;
  description: string;
  verify?: string;
}

export interface CatalogEntry {
  code: string;
  category: string;
  description: string;
  lab?: boolean;
  keywords: string;
}

export const ONTARIO_CODE_CATALOG: CatalogEntry[] = [
  // Diagnostic — Exams
  { code: '01103', category: 'Exams', description: 'Complete Oral Exam — Permanent Dentition', keywords: 'coe new patient complete exam permanent np' },
  { code: '01102', category: 'Exams', description: 'Complete Oral Exam — Mixed Dentition', keywords: 'coe new patient complete exam mixed kid' },
  { code: '01101', category: 'Exams', description: 'Complete Oral Exam — Primary Dentition', keywords: 'coe new patient complete exam primary child' },
  { code: '01201', category: 'Exams', description: 'Limited Oral Exam — New Patient', keywords: 'limited exam new patient' },
  { code: '01202', category: 'Exams', description: 'Recall / Limited Oral Exam — Previous Patient', keywords: 'recall periodic checkup exam' },
  { code: '01204', category: 'Exams', description: 'Specific Oral Exam', keywords: 'specific exam consult limited' },
  { code: '01205', category: 'Exams', description: 'Emergency Oral Exam', keywords: 'emergency urgent pain exam' },
  { code: '01401', category: 'Ortho', description: 'Orthodontic Examination', keywords: 'ortho invisalign consult exam' },
  { code: '01501', category: 'Perio', description: 'Periodontal Examination', keywords: 'perio gum exam' },
  { code: '04911', category: 'Ortho', description: 'Diagnostic Casts / Digital Models — Unmounted', lab: true, keywords: 'study models diagnostic casts itero scan clincheck' },

  // Diagnostic — Radiographs
  { code: '02102', category: 'X-Rays', description: 'Complete Radiograph Series (FMX, min 12 films)', keywords: 'fmx full mouth series radiographs' },
  { code: '02111', category: 'X-Rays', description: 'Periapical Radiograph — 1 Film', keywords: 'pa periapical xray radiograph 1' },
  { code: '02112', category: 'X-Rays', description: 'Periapical Radiographs — 2 Films', keywords: 'pa periapical xray radiograph 2' },
  { code: '02113', category: 'X-Rays', description: 'Periapical Radiographs — 3 Films', keywords: 'pa periapical xray radiograph 3' },
  { code: '02114', category: 'X-Rays', description: 'Periapical Radiographs — 4 Films', keywords: 'pa periapical xray radiograph 4' },
  { code: '02141', category: 'X-Rays', description: 'Bitewing Radiograph — 1 Film', keywords: 'bw bitewing xray 1' },
  { code: '02142', category: 'X-Rays', description: 'Bitewings — 2 Films', keywords: 'bw bitewing xray 2' },
  { code: '02144', category: 'X-Rays', description: 'Bitewings — 4 Films', keywords: 'bw bitewing xray 4' },
  { code: '02601', category: 'X-Rays', description: 'Panoramic Radiograph', keywords: 'pan pano panoramic opg' },
  { code: '02701', category: 'X-Rays', description: 'Cephalometric Radiograph — 1 Film', keywords: 'ceph cephalometric ortho' },
  { code: '07041', category: 'X-Rays', description: 'CBCT Acquisition — Small FOV', keywords: 'cbct 3d scan small fov implant' },
  { code: '07042', category: 'X-Rays', description: 'CBCT Acquisition — Medium FOV', keywords: 'cbct 3d scan medium fov' },
  { code: '07043', category: 'X-Rays', description: 'CBCT Acquisition — Large FOV', keywords: 'cbct 3d scan large fov' },

  // Preventive, Hygiene & Nightguards
  { code: '11111', category: 'Hygiene', description: 'Scaling — 1 Unit (15 min)', keywords: 'scaling hygiene 15' },
  { code: '11112', category: 'Hygiene', description: 'Scaling — 2 Units (30 min)', keywords: 'scaling hygiene 30' },
  { code: '11113', category: 'Hygiene', description: 'Scaling — 3 Units (45 min)', keywords: 'scaling hygiene 45' },
  { code: '11114', category: 'Hygiene', description: 'Scaling — 4 Units (60 min)', keywords: 'scaling hygiene 60' },
  { code: '11117', category: 'Hygiene', description: 'Scaling — Half Unit (7.5 min)', keywords: 'scaling half unit' },
  { code: '11101', category: 'Hygiene', description: 'Polishing — 1 Unit (15 min)', keywords: 'polish prophy 1' },
  { code: '11107', category: 'Hygiene', description: 'Polishing — Half Unit (7.5 min)', keywords: 'polish prophy half' },
  { code: '12113', category: 'Hygiene', description: 'Topical Fluoride — Varnish', keywords: 'fluoride varnish' },
  { code: '12112', category: 'Hygiene', description: 'Topical Fluoride — Gel / Foam', keywords: 'fluoride gel foam tray' },
  { code: '13101', category: 'Hygiene', description: 'Oral Hygiene Instruction (OHI)', keywords: 'ohi oral hygiene instruction' },
  { code: '13401', category: 'Hygiene', description: 'Pit & Fissure Sealant — 1st Tooth in Quad', keywords: 'sealant preventive 1st' },
  { code: '13409', category: 'Hygiene', description: 'Pit & Fissure Sealant — Each Addl Tooth Same Quad', keywords: 'sealant preventive additional' },
  { code: '13601', category: 'Hygiene', description: 'Topical Application of Desensitizing Agent (1 unit)', keywords: 'desensitize sensitivity gluma' },
  { code: '13701', category: 'Nightguards', description: 'Mouthguard, Protective (Sports)', lab: true, keywords: 'sports mouthguard athletic' },
  { code: '14611', category: 'Nightguards', description: 'Bruxism Appliance (Nightguard) — Maxillary', lab: true, keywords: 'nightguard bruxism splint guard upper max hard dual laminate' },
  { code: '14612', category: 'Nightguards', description: 'Bruxism Appliance (Nightguard) — Mandibular', lab: true, keywords: 'nightguard bruxism splint guard lower mand' },
  { code: '14621', category: 'Nightguards', description: 'Bruxism Appliance — Adjustment / Maintenance', keywords: 'nightguard adjustment maintenance check' },
  { code: '14631', category: 'Nightguards', description: 'Bruxism Appliance — Reline / Repair', lab: true, keywords: 'nightguard reline repair' },
  { code: '43711', category: 'Nightguards', description: 'Periodontal Occlusal Guard / Splint — Maxillary', lab: true, keywords: 'perio occlusal guard splint nightguard max' },
  { code: '43712', category: 'Nightguards', description: 'Periodontal Occlusal Guard / Splint — Mandibular', lab: true, keywords: 'perio occlusal guard splint nightguard mand' },
  { code: '78101', category: 'Nightguards', description: 'TMJ / Myofascial Pain Appliance — Maxillary', lab: true, keywords: 'tmj tmd michigan splint anterior bite plane nightguard max' },
  { code: '78102', category: 'Nightguards', description: 'TMJ / Myofascial Pain Appliance — Mandibular', lab: true, keywords: 'tmj tmd splint nightguard mand' },

  // Restorative — Direct & Temporary
  { code: '20111', category: 'Restorative', description: 'Caries / Trauma / Pain Control (Sedative / Temp, Perm)', keywords: 'sedative temp filling irm caries control pain' },
  { code: '20121', category: 'Restorative', description: 'Caries / Trauma / Pain Control (Primary Tooth)', keywords: 'sedative temp primary' },
  { code: '23111', category: 'Restorative', description: 'Perm Anterior Bonded Composite (1-5S: 23111-23115)', keywords: 'anterior composite resin bonded filling' },
  { code: '23311', category: 'Restorative', description: 'Perm Bicuspid Bonded Composite (1-5S: 23311-23315)', keywords: 'premolar bicuspid composite resin bonded filling' },
  { code: '23321', category: 'Restorative', description: 'Perm Molar Bonded Composite (1-5S: 23321-23325)', keywords: 'molar composite resin bonded filling' },
  { code: '23411', category: 'Restorative', description: 'Primary Anterior Bonded Composite (1-5S: 23411-23415)', keywords: 'primary anterior baby tooth composite' },
  { code: '23511', category: 'Restorative', description: 'Primary Posterior Bonded Composite (1-5S: 23511-23515)', keywords: 'primary molar baby tooth composite' },
  { code: '21211', category: 'Restorative', description: 'Perm Bicuspid Amalgam (1-5S: 21211-21215)', keywords: 'premolar bicuspid amalgam silver' },
  { code: '21221', category: 'Restorative', description: 'Perm Molar Amalgam (1-5S: 21221-21225)', keywords: 'molar amalgam silver' },
  { code: '21301', category: 'Restorative', description: 'Pin Retention — 1 Pin (21302=2, 21303=3)', keywords: 'pin retention restorative' },
  { code: '22201', category: 'Restorative', description: 'Stainless Steel Crown — Primary Posterior', keywords: 'ssc stainless steel crown primary baby' },
  { code: '22301', category: 'Restorative', description: 'Stainless Steel Crown — Permanent Posterior', keywords: 'ssc stainless steel crown permanent' },
  { code: '23602', category: 'Restorative', description: 'Core Build-up, Tooth-Coloured (Bonded)', keywords: 'core buildup build-up bonded' },
  { code: '23601', category: 'Restorative', description: 'Core Build-up, Tooth-Coloured (Non-Bonded)', keywords: 'core buildup non-bonded' },
  { code: '23122', category: 'Restorative', description: 'Direct Composite Veneer (verify full vs partial)', keywords: 'direct veneer composite' },

  // Crowns, Implant Crowns & Bridges
  { code: '25731', category: 'Crowns', description: 'Prefabricated Post & Core — 1 Post (25732=2)', keywords: 'post core prefab fiber' },
  { code: '25751', category: 'Crowns', description: 'Cast Post & Core — Single', lab: true, keywords: 'cast post core lab' },
  { code: '25761', category: 'Implants', description: 'Implant Abutment — Prefabricated', keywords: 'implant abutment prefab stock' },
  { code: '25762', category: 'Implants', description: 'Implant Abutment — Custom', lab: true, keywords: 'implant custom abutment zirconia titanium' },
  { code: '27201', category: 'Crowns', description: 'Crown — Porcelain / Ceramic / Zirconia / e.max', lab: true, keywords: 'crown zirconia emax ceramic porcelain' },
  { code: '27211', category: 'Crowns', description: 'Crown — Porcelain Fused to Metal (PFM)', lab: true, keywords: 'crown pfm metal porcelain' },
  { code: '27301', category: 'Crowns', description: 'Crown — Full Cast Metal (Gold)', lab: true, keywords: 'crown gold full cast metal' },
  { code: '27206', category: 'Implants', description: 'Implant-Supported Crown — Porcelain / Ceramic / Zirconia', lab: true, keywords: 'implant crown zirconia ceramic porcelain screw retained' },
  { code: '27216', category: 'Implants', description: 'Implant-Supported Crown — PFM', lab: true, keywords: 'implant crown pfm' },
  { code: '27306', category: 'Implants', description: 'Implant-Supported Crown — Full Cast Metal', lab: true, keywords: 'implant crown gold cast metal' },
  { code: '27401', category: 'Crowns', description: 'Provisional / Lab-Processed Temporary Crown', lab: true, keywords: 'provisional temp crown lab' },
  { code: '27602', category: 'Crowns', description: 'Porcelain / Ceramic Veneer', lab: true, keywords: 'porcelain veneer indirect' },
  { code: '29101', category: 'Crowns', description: 'Recementation of Crown / Inlay / Onlay', keywords: 'recement crown off loose' },
  { code: '29301', category: 'Crowns', description: 'Removal of Crown / Inlay', keywords: 'remove cut off crown' },
  { code: '62501', category: 'Bridges', description: 'Bridge Pontic — Porcelain / Ceramic', lab: true, keywords: 'bridge pontic ceramic zirconia' },
  { code: '67201', category: 'Bridges', description: 'Bridge Retainer Crown — Porcelain / Ceramic', lab: true, keywords: 'bridge retainer abutment crown ceramic' },
  { code: '67211', category: 'Bridges', description: 'Bridge Retainer Crown — PFM', lab: true, keywords: 'bridge retainer abutment crown pfm' },
  { code: '69101', category: 'Bridges', description: 'Recementation of Fixed Bridge', keywords: 'recement bridge' },

  // Endodontics
  { code: '32221', category: 'Endo', description: 'Pulpotomy — Permanent Tooth', keywords: 'pulpotomy permanent' },
  { code: '32222', category: 'Endo', description: 'Pulpotomy — Primary Tooth', keywords: 'pulpotomy primary baby' },
  { code: '32311', category: 'Endo', description: 'Pulpectomy — Perm 1 Canal (32312=2, 32313=3, 32314=4+)', keywords: 'pulpectomy open medicate endo emergency' },
  { code: '32321', category: 'Endo', description: 'Pulpectomy — Primary Anterior (32322=Posterior)', keywords: 'pulpectomy primary baby' },
  { code: '33111', category: 'Endo', description: 'RCT — 1 Canal (5th digit: 1=norm, 2=diff, 3=anat, 4=calc, 5=retx)', keywords: 'rct endo root canal 1' },
  { code: '33121', category: 'Endo', description: 'RCT — 2 Canals (33121-33125)', keywords: 'rct endo root canal 2' },
  { code: '33131', category: 'Endo', description: 'RCT — 3 Canals (33131-33135)', keywords: 'rct endo root canal 3' },
  { code: '33141', category: 'Endo', description: 'RCT — 4+ Canals (33141-33145)', keywords: 'rct endo root canal 4' },
  { code: '39201', category: 'Endo', description: 'Emergency Open & Drain (Through Tooth)', keywords: 'open drain endo abscess emergency' },

  // Periodontics & Bone Grafting
  { code: '42311', category: 'Perio', description: 'Gingivoplasty / Gingivectomy (per sextant)', keywords: 'gingivectomy gingivoplasty laser tissue' },
  { code: '42611', category: 'Bone Graft', description: 'Periodontal Bone Graft — Autogenous / Allograft (Single Site)', keywords: 'bone graft perio defect autogenous allograft' },
  { code: '42621', category: 'Bone Graft', description: 'Guided Tissue Regeneration — Membrane (Resorbable / Non-resorb)', keywords: 'membrane gtr gbr collagen barrier bone graft' },
  { code: '43111', category: 'Perio', description: 'Periodontal Splinting — Intracoronal / Extracoronal', keywords: 'splint mobile teeth perio wire' },
  { code: '43311', category: 'Perio', description: 'Occlusal Equilibration — 1 Unit (43312=2u)', keywords: 'occlusal adjustment equilibration high bite' },
  { code: '43421', category: 'Perio', description: 'Root Planing — 1 Unit (43422=2u, 43423=3u, 43424=4u)', keywords: 'root planing rp srp perio deep cleaning' },
  { code: '43427', category: 'Perio', description: 'Root Planing — Half Unit (7.5 min)', keywords: 'root planing half unit' },

  // Dentures
  { code: '51101', category: 'Dentures', description: 'Complete Denture — Maxillary', lab: true, keywords: 'complete full denture upper max' },
  { code: '51102', category: 'Dentures', description: 'Complete Denture — Mandibular', lab: true, keywords: 'complete full denture lower mand' },
  { code: '51301', category: 'Dentures', description: 'Immediate Complete Denture — Maxillary (51302=Mand)', lab: true, keywords: 'immediate denture' },
  { code: '52301', category: 'Dentures', description: 'Acrylic Partial Denture w/ Clasps — Max (52302=Mand)', lab: true, keywords: 'acrylic partial flipper denture' },
  { code: '53101', category: 'Dentures', description: 'Cast Partial Denture (RPD) — Maxillary', lab: true, keywords: 'cast rpd partial denture upper max' },
  { code: '53102', category: 'Dentures', description: 'Cast Partial Denture (RPD) — Mandibular', lab: true, keywords: 'cast rpd partial denture lower mand' },
  { code: '54201', category: 'Dentures', description: 'Denture Adjustment — Minor (1 unit)', keywords: 'denture adjustment sore spot' },
  { code: '55101', category: 'Dentures', description: 'Denture Repair — No Impression (55201=With Imp)', lab: true, keywords: 'denture repair broken cracked tooth' },
  { code: '56211', category: 'Dentures', description: 'Chairside Reline Complete — Maxillary (56212=Mand)', keywords: 'reline chairside complete denture' },
  { code: '56231', category: 'Dentures', description: 'Lab Reline Complete — Maxillary (56232=Mand)', lab: true, keywords: 'reline lab complete denture' },
  { code: '56511', category: 'Dentures', description: 'Tissue Conditioning — Maxillary (56512=Mand)', keywords: 'tissue conditioner soft reline' },

  // Oral Surgery, Bone Augmentation & Implants
  { code: '71101', category: 'Surgery', description: 'Extraction — Erupted Uncomplicated (1st tooth)', keywords: 'exo extraction simple uncomplicated' },
  { code: '71109', category: 'Surgery', description: 'Extraction — Erupted Uncomplicated (Each addl, same quad)', keywords: 'exo extraction simple additional' },
  { code: '71201', category: 'Surgery', description: 'Extraction — Erupted Complicated / Surgical (1st tooth)', keywords: 'exo extraction surgical flap section' },
  { code: '71209', category: 'Surgery', description: 'Extraction — Erupted Complicated / Surgical (Each addl)', keywords: 'exo extraction surgical additional' },
  { code: '72111', category: 'Surgery', description: 'Extraction — Impacted Soft Tissue', keywords: 'impacted soft tissue wisdom exo' },
  { code: '72211', category: 'Surgery', description: 'Extraction — Impacted Partial Bony', keywords: 'impacted partial bony wisdom exo' },
  { code: '72221', category: 'Surgery', description: 'Extraction — Impacted Complete Bony', keywords: 'impacted complete full bony wisdom exo' },
  { code: '72311', category: 'Surgery', description: 'Residual Root Removal — Soft Tissue (72321=Bone)', keywords: 'root tip residual removal' },
  { code: '73411', category: 'Bone Graft', description: 'Alveolar Ridge Augmentation — Alloplast / Synthetic Graft', keywords: 'bone graft socket preservation ridge augmentation synthetic alloplast' },
  { code: '73431', category: 'Bone Graft', description: 'Alveolar Ridge Augmentation — Allograft / Xenograft', keywords: 'bone graft socket preservation ridge augmentation allograft xenograft' },
  { code: '75111', category: 'Surgery', description: 'Incision & Drainage (I&D) — Intraoral Soft Tissue', keywords: 'i&d incision drainage abscess swelling' },
  { code: '79601', category: 'Surgery', description: 'Frenectomy — Labial / Lingual', keywords: 'frenectomy tongue tie lip' },
  { code: '79921', category: 'Bone Graft', description: 'Sinus Elevation / Bone Augmentation (Implant Site)', keywords: 'sinus lift elevation bone graft implant internal lateral' },
  { code: '79931', category: 'Implants', description: 'Endosseous Implant Placement — Surgical (Stage 1 / Fixture)', keywords: 'implant surgical placement fixture stage 1' },
  { code: '79932', category: 'Implants', description: 'Endosseous Implant — Stage 2 Uncovery / Healing Abutment', keywords: 'implant uncovery stage 2 healing abutment' },

  // Orthodontics, Invisalign & Lingual Wires
  { code: '80601', category: 'Ortho', description: 'Orthodontic Observation & Adjustment (Invisalign / Fixed Check)', keywords: 'invisalign followup check ortho adjustment ipr progress' },
  { code: '80631', category: 'Ortho', description: 'Repair / Rebond Fixed Orthodontic Appliance (Lingual Wire / Bracket)', keywords: 'lingual wire repair rebond recement fixed retainer loose broken' },
  { code: '80641', category: 'Ortho', description: 'Removal of Fixed Orthodontic Appliance (Lingual Wire / Attachments)', keywords: 'remove lingual wire debond attachments fixed retainer' },
  { code: '83101', category: 'Ortho', description: 'Removable Retention Appliance (Essix / Hawley Retainer)', lab: true, keywords: 'essix vivera hawley retainer removable ortho' },
  { code: '83201', category: 'Ortho', description: 'Fixed Retention Appliance — Bonded Lingual Wire (verify 81211)', lab: true, keywords: 'lingual wire fixed retainer bonded ortho 3-3' },
  { code: '84101', category: 'Ortho', description: 'Limited / Minor Orthodontic Therapy (Invisalign Express / Lite)', lab: true, keywords: 'invisalign lite express limited minor tooth movement aligner' },
  { code: '85101', category: 'Ortho', description: 'Comprehensive Orthodontic Therapy (Invisalign Comprehensive)', lab: true, keywords: 'invisalign comprehensive full aligner ortho' },

  // Adjunctive & Sedation
  { code: '91121', category: 'Adjunctive', description: 'Emergency Palliative Treatment (Smoothing / Meds)', keywords: 'palliative smooth sharp edge temp' },
  { code: '92411', category: 'Sedation', description: 'Nitrous Oxide (92411=1u, 92412=2u, 92413=3u, 92414=4u)', keywords: 'nitrous oxide n2o sedation' },
  { code: '92421', category: 'Sedation', description: 'Oral Sedation (92421=1u, 92422=2u, 92423=3u, 92424=4u)', keywords: 'oral minimal sedation triazolam' },
  { code: '92431', category: 'Sedation', description: 'Combined Oral + Nitrous (92431=1u, 92432=2u, 92433=3u)', keywords: 'combined oral nitrous sedation' },
  { code: '93111', category: 'Adjunctive', description: 'Consultation With Patient (1 unit)', keywords: 'consult consultation discussion' },
];

function isValidFdi(numStr: string): boolean {
  const n = Number(numStr);
  if (!Number.isInteger(n)) return false;
  const q = Math.floor(n / 10);
  const t = n % 10;
  if (q >= 1 && q <= 4) return t >= 1 && t <= 8;
  if (q >= 5 && q <= 8) return t >= 1 && t <= 5;
  return false;
}

function normalizeSurfaces(raw: string): string {
  const order = ['M', 'O', 'D', 'B', 'L', 'F', 'I'];
  const upper = raw.toUpperCase();
  return order.filter((c) => upper.includes(c)).join('');
}

function extractUnitsFromClause(clause: string): number | null {
  const minMatch = clause.match(/\b(\d{1,3})\s*(?:m|min|mins|minute|minutes)\b/i);
  if (minMatch) return Math.max(1, Math.ceil(Number(minMatch[1]) / 15));

  const unitMatch = clause.match(/\b(\d+(?:\.\d+)?)\s*(?:u|unit|units)\b/i);
  if (unitMatch) return Number(unitMatch[1]);

  const bareNum = clause.match(/\b(1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9]|60|75|90|120|[1-8])\b/);
  if (bareNum) {
    const val = Number(bareNum[1]);
    return val >= 10 ? Math.max(1, Math.ceil(val / 15)) : val;
  }
  return null;
}

export function parseQuickShorthand(input: string): QuickCodeHit[] {
  const raw = input.trim();
  if (!raw) return [];

  const clauses = raw
    .split(/[,;+&\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const hits: QuickCodeHit[] = [];
  let simpleExoCount = 0;
  let surgExoCount = 0;
  let sealantCount = 0;

  for (const clause of clauses) {
    const lower = clause.toLowerCase();

    if (/\b(coe|np|new\s*patient|complete\s*exam)\b/.test(lower)) {
      const code = /\bmixed\b/.test(lower) ? '01102' : /\b(prim|child|kid)\b/.test(lower) ? '01101' : '01103';
      hits.push({ code, description: `Complete Oral Exam (${code === '01101' ? 'Primary' : code === '01102' ? 'Mixed' : 'Permanent'})` });
      continue;
    }
    if (/\b(recall|rec|periodic)\b/.test(lower)) {
      hits.push({ code: '01202', description: 'Recall / Limited Oral Exam' });
      continue;
    }
    if (/\b(emerg|urgent)\b/.test(lower) && !/\b(drain|open|pall)\b/.test(lower)) {
      hits.push({ code: '01205', description: 'Emergency Oral Exam' });
      continue;
    }
    if (/\b(spec|specific)\b/.test(lower)) {
      hits.push({ code: '01204', description: 'Specific Oral Exam' });
      continue;
    }
    if (/\bconsult\b/.test(lower) && !/\b(ortho|invisalign)\b/.test(lower)) {
      hits.push({ code: '93111', units: '1u', description: 'Consultation With Patient (1 unit)' });
      continue;
    }

    const paMatch = lower.match(/\b(?:(\d)\s*)?pas?\b/);
    if (paMatch && !/\bpan\b/.test(lower)) {
      const count = Math.min(9, Math.max(1, Number(paMatch[1] ?? 1)));
      const toothMatch = clause.match(/\b([1-8][1-8])\b/);
      hits.push({
        code: `0211${count}`,
        tooth: toothMatch && isValidFdi(toothMatch[1]) ? toothMatch[1] : undefined,
        description: `Periapical Radiograph (${count} film${count === 1 ? '' : 's'})`,
      });
      continue;
    }
    const bwMatch = lower.match(/\b(?:(\d)\s*)?bws?\b|bitewing/);
    if (bwMatch) {
      const count = Math.min(4, Math.max(1, Number(bwMatch[1] ?? 2)));
      hits.push({
        code: `0214${count}`,
        description: `Bitewing Radiographs (${count} film${count === 1 ? '' : 's'})`,
        verify: bwMatch[1] ? undefined : 'Defaulted to 2 BWs (02142); type 4bw for 02144',
      });
      continue;
    }
    if (/\bfmx\b/.test(lower)) {
      hits.push({ code: '02102', description: 'Complete Radiograph Series (FMX)' });
      continue;
    }
    if (/\b(pan|pano|panoramic|opg)\b/.test(lower)) {
      hits.push({ code: '02601', description: 'Panoramic Radiograph' });
      continue;
    }
    if (/\bceph\b/.test(lower)) {
      hits.push({ code: '02701', description: 'Cephalometric Radiograph' });
      continue;
    }
    if (/\bcbct\b/.test(lower)) {
      hits.push({ code: '07041', description: 'CBCT Acquisition (Small FOV)', verify: '07041 Small / 07042 Med / 07043 Large' });
      continue;
    }

    if (/\b(scal|scaling)\b/.test(lower)) {
      const u = extractUnitsFromClause(lower) ?? 2;
      const whole = Math.floor(u);
      const hasHalf = Math.abs(u - whole - 0.5) < 0.01;
      if (whole >= 1 && whole <= 6) {
        hits.push({ code: `1111${whole}`, units: `${whole}u`, description: `Scaling (${whole} unit${whole === 1 ? '' : 's'})` });
      }
      if (hasHalf) {
        hits.push({ code: '11117', units: '0.5u', description: 'Scaling (Half unit / 7.5 min)' });
      }
      continue;
    }
    if (/\b(rp|root\s*plan|srp)\b/.test(lower)) {
      const u = extractUnitsFromClause(lower) ?? 2;
      const whole = Math.floor(u);
      const hasHalf = Math.abs(u - whole - 0.5) < 0.01;
      if (whole >= 1 && whole <= 6) {
        hits.push({ code: `4342${whole}`, units: `${whole}u`, description: `Root Planing (${whole} unit${whole === 1 ? '' : 's'})` });
      }
      if (hasHalf) {
        hits.push({ code: '43427', units: '0.5u', description: 'Root Planing (Half unit / 7.5 min)' });
      }
      continue;
    }
    if (/\b(pol|polish|prophy)\b/.test(lower)) {
      const u = extractUnitsFromClause(lower) ?? 1;
      const code = u === 0.5 ? '11107' : u >= 2 ? '11102' : '11101';
      hits.push({ code, units: `${u}u`, description: `Polishing (${u} unit${u === 1 ? '' : 's'})` });
      continue;
    }
    if (/\b(fluoride|fl|varnish)\b/.test(lower)) {
      const code = /\b(gel|foam)\b/.test(lower) ? '12112' : /\brinse\b/.test(lower) ? '12111' : '12113';
      hits.push({ code, description: code === '12113' ? 'Fluoride Varnish' : code === '12112' ? 'Fluoride Gel / Foam' : 'Fluoride Rinse' });
      continue;
    }
    if (/\b(desens|gluma|sensitiv)\b/.test(lower)) {
      hits.push({ code: '13601', units: '1u', description: 'Desensitizing Agent (1 unit)' });
      continue;
    }
    if (/\b(occl\s*eq|equil|high\s*bite|occl\s*adj)\b/.test(lower)) {
      hits.push({ code: '43311', units: '1u', description: 'Occlusal Equilibration (1 unit)' });
      continue;
    }

    if (/\b(sed|sedation|n2o|nitrous|oral|triazolam)\b/.test(lower) && !/\b(surgery|sedative)\b/.test(lower)) {
      const isCombined = /\b(comb|combined|both)\b/.test(lower) || (/\boral\b/.test(lower) && /\b(n2o|nitrous)\b/.test(lower));
      const isOral = /\b(oral|triazolam)\b/.test(lower);
      const prefix = isCombined ? '9243' : isOral ? '9242' : '9241';
      const label = isCombined ? 'Combined Oral + Nitrous' : isOral ? 'Oral Minimal Sedation' : 'Nitrous Oxide';
      const units = Math.min(8, Math.max(1, Math.round(extractUnitsFromClause(lower) ?? 2)));
      hits.push({
        code: `${prefix}${units}`,
        units: `${units}u`,
        description: `${label} (${units} x 15-min unit${units === 1 ? '' : 's'})`,
      });
      continue;
    }

    const toothMatch = clause.match(/\b([1-8][1-8])\b/);
    const tooth = toothMatch && isValidFdi(toothMatch[1]) ? toothMatch[1] : undefined;

    // Lingual Wires & Retainers
    if (/\b(lingual\s*wire|fixed\s*retainer|bonded\s*retainer|wire)\b/.test(lower)) {
      if (/\b(rebond|repair|recement|fix|loose|broken)\b/.test(lower)) {
        hits.push({ code: '80631', tooth, description: 'Repair / Rebond Fixed Lingual Wire' });
      } else if (/\b(remov|debond|take\s*off)\b/.test(lower)) {
        hits.push({ code: '80641', tooth, description: 'Removal of Fixed Lingual Wire / Appliance' });
      } else {
        hits.push({
          code: '83201',
          tooth,
          lab: true,
          description: 'Fixed Retention Appliance (Bonded Lingual Wire)',
          verify: 'Verify 83201 vs 81211 (fixed retainer) in ABELdent',
        });
      }
      continue;
    }

    // Essix / Removable Retainers
    if (/\b(essix|vivera|hawley|retainer)\b/.test(lower)) {
      hits.push({ code: '83101', lab: true, description: 'Removable Retainer (Essix / Hawley)' });
      continue;
    }

    // Invisalign / Ortho
    if (/\b(invisalign|aligner|ortho|clincheck)\b/.test(lower)) {
      if (/\b(consult|exam)\b/.test(lower)) {
        hits.push({ code: '01401', description: 'Orthodontic Examination' });
      } else if (/\b(scan|itero|record|model|clincheck)\b/.test(lower)) {
        hits.push({ code: '04911', lab: true, description: 'Diagnostic Casts / Digital Ortho Scan' });
      } else if (/\b(follow|check|progress|adj|ipr|refin)\b/.test(lower)) {
        hits.push({ code: '80601', description: 'Orthodontic Observation & Adjustment (Invisalign Check)' });
      } else if (/\b(debond|remov)\b/.test(lower)) {
        hits.push({ code: '80641', description: 'Removal of Attachments / Fixed Ortho Appliance' });
      } else if (/\b(lite|express|limit|minor)\b/.test(lower)) {
        hits.push({ code: '84101', lab: true, description: 'Limited / Minor Orthodontic Therapy (Invisalign Lite/Express)' });
      } else {
        hits.push({
          code: '85101',
          lab: true,
          description: 'Comprehensive Orthodontic Therapy (Invisalign)',
          verify: '85101 Comprehensive vs 84101 Lite/Express vs 80601 Follow-up',
        });
      }
      continue;
    }

    // Bone Grafting & Membranes
    if (/\b(sinus\s*lift|sinus\s*elev)\b/.test(lower)) {
      hits.push({
        code: '79921',
        tooth,
        description: 'Sinus Elevation / Bone Augmentation',
        verify: 'Verify 79921 vs 73411/73431 in ABELdent',
      });
      continue;
    }
    if (/\b(membrane|gtr|gbr)\b/.test(lower)) {
      hits.push({ code: '42621', tooth, description: 'Guided Tissue Regeneration (Membrane)' });
      if (/\bgraft\b/.test(lower)) {
        hits.push({ code: '73431', tooth, description: 'Alveolar Ridge Augmentation (Allograft/Xenograft)' });
      }
      continue;
    }
    if (/\b(bone\s*graft|socket\s*graft|socket\s*pres|ridge\s*aug|graft)\b/.test(lower)) {
      const isPerio = /\bperio\b/.test(lower);
      const isSynth = /\b(synth|alloplast)\b/.test(lower);
      const code = isPerio ? '42611' : isSynth ? '73411' : '73431';
      hits.push({
        code,
        tooth,
        description: isPerio
          ? 'Periodontal Bone Graft (Single Site)'
          : isSynth
            ? 'Alveolar Bone Graft (Synthetic / Alloplast)'
            : 'Socket / Ridge Bone Graft (Allograft / Xenograft)',
        verify: 'Verify 73431 / 73411 / 42611 in ABELdent',
      });
      continue;
    }

    // Implants (Surgical, Uncovery, Abutments, Implant Crowns)
    if (/\bimplant\b|\bimp\b|\buncover|\bhealing\s*abut|\babutment\b/.test(lower)) {
      if (/\b(uncover|stage\s*2|healing\s*abut)\b/.test(lower)) {
        hits.push({ code: '79932', tooth, description: 'Implant Stage 2 Uncovery / Healing Abutment' });
      } else if (/\bcustom\s*abut/.test(lower)) {
        hits.push({ code: '25762', tooth, lab: true, description: 'Custom Implant Abutment' });
      } else if (/\babutment\b/.test(lower)) {
        hits.push({ code: '25761', tooth, description: 'Prefabricated Implant Abutment' });
      } else if (/\bcrown\b/.test(lower)) {
        const isPfm = /\bpfm\b/.test(lower);
        const isGold = /\bgold\b/.test(lower);
        hits.push({
          code: isPfm ? '27216' : isGold ? '27306' : '27206',
          tooth,
          lab: true,
          description: `Implant-Supported Crown (${isPfm ? 'PFM' : isGold ? 'Cast Metal' : 'Porcelain / Zirconia'})`,
        });
      } else {
        hits.push({ code: '79931', tooth, description: 'Endosseous Implant Placement (Surgical Stage 1)' });
      }
      continue;
    }

    // Nightguards & TMJ Splints
    if (/\b(ng|nightguard|night\s*guard|splint|guard|brux|tmj|tmd)\b/.test(lower)) {
      const isLower = /\b(lower|mand|mandibular)\b/.test(lower);
      if (/\b(adj|adjust|maint)\b/.test(lower)) {
        hits.push({ code: '14621', description: 'Bruxism Appliance — Adjustment / Maintenance' });
      } else if (/\b(reline|repair)\b/.test(lower)) {
        hits.push({ code: '14631', lab: true, description: 'Bruxism Appliance — Reline / Repair' });
      } else if (/\b(tmj|tmd|michigan|bite\s*plane|nti)\b/.test(lower)) {
        hits.push({
          code: isLower ? '78102' : '78101',
          lab: true,
          description: `TMJ / Myofascial Splint (${isLower ? 'Mandibular' : 'Maxillary'})`,
          verify: 'Verify 78101/78102 (TMJ) vs 14611/14612 (Bruxism) vs 43711',
        });
      } else if (/\bsports\b/.test(lower)) {
        hits.push({ code: '13701', lab: true, description: 'Sports Mouthguard' });
      } else {
        hits.push({
          code: isLower ? '14612' : '14611',
          lab: true,
          description: `Bruxism Nightguard (${isLower ? 'Mandibular' : 'Maxillary'})`,
        });
      }
      continue;
    }

    if (/\bsealant\b/.test(lower)) {
      sealantCount += 1;
      hits.push({
        code: sealantCount === 1 ? '13401' : '13409',
        tooth,
        description: sealantCount === 1 ? 'Sealant (1st tooth in quad)' : 'Sealant (Addl tooth same quad)',
      });
      continue;
    }

    if (/\b(sedative|irm|caries\s*control|temp\s*fill)\b/.test(lower)) {
      const isPrimary = tooth ? Number(tooth) >= 51 : false;
      hits.push({ code: isPrimary ? '20121' : '20111', tooth, description: `Caries / Trauma / Pain Control (${isPrimary ? 'Primary' : 'Permanent'})` });
      continue;
    }

    if (/\bpall\b|\bpalliative\b/.test(lower)) {
      hits.push({ code: '91121', tooth, description: 'Emergency Palliative Treatment' });
      continue;
    }

    if (/\b(i&d|incision|drainage)\b/.test(lower)) {
      hits.push({ code: '75111', tooth, description: 'Incision & Drainage — Intraoral Soft Tissue' });
      continue;
    }

    if (/\bopen\s*(?:&|and)?\s*drain\b/.test(lower)) {
      hits.push({ code: '39201', tooth, description: 'Emergency Open & Drain (Through Tooth)' });
      continue;
    }

    if (/\b(rct|endo)\b/.test(lower)) {
      const canalMatch = lower.match(/\b([1-4])\s*(?:c|canal|canals)?\b/);
      const canals = canalMatch && canalMatch[1] !== tooth?.[0] ? canalMatch[1] : '1';
      const fifth = /\b(retx|retreat|retreatment)\b/.test(lower)
        ? '5'
        : /\bcalc/.test(lower)
          ? '4'
          : /\b(curv|anat|s-shape)/.test(lower)
            ? '3'
            : /\bdiff|limit/.test(lower)
              ? '2'
              : '1';
      hits.push({
        code: `331${canals}${fifth}`,
        tooth,
        description: `Root Canal Therapy (${canals} canal${canals === '1' ? '' : 's'})`,
        verify: canalMatch ? undefined : 'Defaulted to 1 canal — add canal # (e.g. "46 rct 3 calc")',
      });
      continue;
    }
    if (/\bpulpect/.test(lower)) {
      const isPrimary = tooth ? Number(tooth) >= 51 : false;
      if (isPrimary) {
        const pos = Number(tooth) % 10;
        hits.push({ code: pos <= 3 ? '32321' : '32322', tooth, description: 'Pulpectomy — Primary Tooth' });
      } else {
        const canalMatch = lower.match(/\b([1-4])\b/);
        const canals = canalMatch ? canalMatch[1] : '1';
        hits.push({ code: `3231${canals}`, tooth, description: `Pulpectomy (${canals} canal${canals === '1' ? '' : 's'})` });
      }
      continue;
    }
    if (/\bpulpot/.test(lower)) {
      const isPrimary = tooth ? Number(tooth) >= 51 : false;
      hits.push({ code: isPrimary ? '32222' : '32221', tooth, description: `Pulpotomy (${isPrimary ? 'Primary' : 'Permanent'})` });
      continue;
    }

    if (/\bssc\b/.test(lower)) {
      const isPrimary = tooth ? Number(tooth) >= 51 : false;
      hits.push({ code: isPrimary ? '22201' : '22301', tooth, description: `Stainless Steel Crown (${isPrimary ? 'Primary' : 'Permanent'})` });
      continue;
    }

    if (/\brecement\b/.test(lower)) {
      const isBridge = /\bbridge\b/.test(lower);
      hits.push({ code: isBridge ? '69101' : '29101', tooth, description: isBridge ? 'Recementation of Fixed Bridge' : 'Recementation of Crown / Inlay / Onlay' });
      continue;
    }

    if (/\b(exo|ext|extract|extraction|bony|impacted|root\s*tip)\b/.test(lower)) {
      if (/\bcomplete\s*bony\b/.test(lower)) {
        hits.push({ code: '72221', tooth, description: 'Extraction — Impacted Complete Bony' });
      } else if (/\bpartial\s*bony\b/.test(lower)) {
        hits.push({ code: '72211', tooth, description: 'Extraction — Impacted Partial Bony' });
      } else if (/\bsoft\s*tissue\b/.test(lower)) {
        hits.push({ code: '72111', tooth, description: 'Extraction — Impacted Soft Tissue' });
      } else if (/\broot/.test(lower)) {
        hits.push({ code: '72311', tooth, description: 'Residual Root Removal (Soft Tissue)', verify: '72311 Soft / 72321 Bone' });
      } else if (/\b(surg|surgical|flap|section)\b/.test(lower)) {
        surgExoCount += 1;
        hits.push({
          code: surgExoCount === 1 ? '71201' : '71209',
          tooth,
          description: surgExoCount === 1 ? 'Surgical Extraction (1st)' : 'Surgical Extraction (Addl same quad)',
        });
      } else {
        simpleExoCount += 1;
        hits.push({
          code: simpleExoCount === 1 ? '71101' : '71109',
          tooth,
          description: simpleExoCount === 1 ? 'Simple Extraction (1st)' : 'Simple Extraction (Addl same quad)',
        });
      }
      continue;
    }

    if (/\b(crown|crn|pfm|zirc|zirconia|emax|gold)\b/.test(lower)) {
      if (/\bcore\b/.test(lower)) {
        hits.push({ code: '23602', tooth, description: 'Core Build-up (Bonded)' });
      }
      const isPfm = /\b(pfm|porcelain\s*fused)\b/.test(lower);
      const isGold = /\bgold\b/.test(lower);
      const code = isPfm ? '27211' : isGold ? '27301' : '27201';
      hits.push({
        code,
        tooth,
        lab: true,
        description: isPfm ? 'Crown — PFM' : isGold ? 'Crown — Full Cast Metal' : 'Crown — Porcelain / Ceramic / Zirconia',
      });
      continue;
    }
    if (/\bcore\b/.test(lower)) {
      hits.push({ code: /\bnon/.test(lower) ? '23601' : '23602', tooth, description: 'Core Build-up, Tooth-Coloured' });
      continue;
    }
    if (/\bpost\b/.test(lower)) {
      hits.push({ code: /\bcast\b/.test(lower) ? '25751' : '25731', tooth, lab: /\bcast\b/.test(lower), description: /\bcast\b/.test(lower) ? 'Cast Post & Core' : 'Prefabricated Post & Core' });
      continue;
    }
    if (/\bveneer\b/.test(lower)) {
      const isDirect = /\bdirect\b/.test(lower);
      hits.push({ code: isDirect ? '23122' : '27602', tooth, lab: !isDirect, description: isDirect ? 'Direct Composite Veneer' : 'Porcelain Veneer' });
      continue;
    }

    if (/\breline\b/.test(lower)) {
      const isLower = /\b(lower|mand|mandibular)\b/.test(lower);
      const isChair = /\bchair/.test(lower);
      const code = isChair ? (isLower ? '56212' : '56211') : (isLower ? '56232' : '56231');
      hits.push({ code, lab: !isChair, description: `Complete Denture Reline (${isChair ? 'Chairside' : 'Lab'}, ${isLower ? 'Mand' : 'Max'})` });
      continue;
    }
    if (/\b(rpd|partial\s*denture)\b/.test(lower)) {
      const isLower = /\b(lower|mand|mandibular)\b/.test(lower);
      const isAcrylic = /\b(acryl|flipper)\b/.test(lower);
      const code = isAcrylic ? (isLower ? '52302' : '52301') : (isLower ? '53102' : '53101');
      hits.push({ code, lab: true, description: `${isAcrylic ? 'Acrylic' : 'Cast'} RPD (${isLower ? 'Mandibular' : 'Maxillary'})` });
      continue;
    }
    if (/\bdenture\b/.test(lower)) {
      if (/\badjust/.test(lower)) {
        hits.push({ code: '54201', units: '1u', description: 'Denture Adjustment — Minor (1 unit)' });
      } else if (/\brepair/.test(lower)) {
        hits.push({ code: '55101', lab: true, description: 'Denture Repair (verify no-imp 55101 vs w/imp 55201)' });
      } else {
        const isLower = /\b(lower|mand|mandibular)\b/.test(lower);
        hits.push({ code: isLower ? '51102' : '51101', lab: true, description: `Complete Denture (${isLower ? 'Mandibular' : 'Maxillary'})` });
      }
      continue;
    }

    if (tooth) {
      const tokens = clause.replace(tooth, '').trim().split(/\s+/);
      const surfCandidate = tokens.find((t) => /^[modblfi]{1,5}$/i.test(t));
      if (surfCandidate) {
        const surfText = normalizeSurfaces(surfCandidate);
        const surfCount = Math.min(5, Math.max(1, countSurfaces(surfText)));
        const tClass = classifyFdiTooth(tooth);
        const isAmalgam = /\b(amalg|amalgam|silver)\b/.test(lower);
        const isNonBonded = /\b(non-?bond|unbond|gic)\b/.test(lower);

        let prefix = '';
        if (isAmalgam) {
          if (tClass === 'Primary Anterior' || tClass === 'Primary Molar') prefix = '2111';
          else if (tClass === 'Permanent Bicuspid') prefix = '2121';
          else if (tClass === 'Permanent Molar') prefix = '2122';
        } else {
          if (tClass === 'Permanent Anterior') prefix = isNonBonded ? '2310' : '2311';
          else if (tClass === 'Permanent Bicuspid') prefix = isNonBonded ? '2321' : '2331';
          else if (tClass === 'Permanent Molar') prefix = isNonBonded ? '2322' : '2332';
          else if (tClass === 'Primary Anterior') prefix = isNonBonded ? '2340' : '2341';
          else if (tClass === 'Primary Molar') prefix = isNonBonded ? '2350' : '2351';
        }

        if (prefix) {
          hits.push({
            code: `${prefix}${surfCount}`,
            tooth,
            surfaces: surfText,
            description: `${tClass} ${isAmalgam ? 'Amalgam' : 'Composite'} (${surfCount}S)`,
          });
        }
      }
    }
  }

  return hits;
}

export function searchOntarioCatalog(query: string): CatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return ONTARIO_CODE_CATALOG;
  const terms = q.split(/\s+/);
  return ONTARIO_CODE_CATALOG.filter((entry) => {
    const hay = `${entry.code} ${entry.category} ${entry.description} ${entry.keywords}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}