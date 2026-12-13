# Changelog

All notable changes to the Dental SOAP Note Generator on **2026-12-11**.

---

## [2026-12-11]

### Updated — Existing Templates (`templates/`)
- **`direct-restoration.v1.json` (`RES`, `v1.9.0`):**
  - Isolation now renders as part of the treatment: the `O:` tooth line ends at the clinical/esthetic finding, and `P:` opens the per-tooth Tx block with `- Isolation: ...` (matches `crown-delivery`).
  - Added optional `objective_notes` (renders in `O:` as `Notes: ...`) and `plan_notes` (renders in `P:` as `Plan notes: ...`).
  - Added `composite_type` option `bulk_fill_packable_flow_liner`, worded "Bulk-fill packable with flowable liner" so the type clause names the liner.
  - Changed the `standard` preset group default for `isolation` from `rubber_dam` to `cotton_rolls` (cotton rolls + dry angles + HVE).
  - Added `composite_brand` option `filtek_supreme_flow`, and removed the brand from the type text so the type describes the technique, not a product.
  - Added a separate `liner_brand` field ("Flowable liner") and a `- Liner: ...` note line, because a two-or-more-surface restoration uses **two** materials: a flowable liner and a bulk-fill packable body.
  - `standard` preset defaults now cover the common two-material case: `composite_type: bulk_fill_packable_flow_liner`, body `filtek_one_bulk`, `liner_brand: filtek_supreme_flow`, `placement_technique: bulk_fill`, and `shade: A1`. Two questions leave the standard flow; single-surface and anterior cases inherit these defaults and are corrected in place until rules can choose them.

### Changed — Tests (`tests/`)
- **`tests/workflow.test.ts`:** fixture now answers `la_second_used` and both `composite_type` nodes; asserts the new `O:`/`P:` isolation placement plus the two notes lines; the F2 preset-skip key list was corrected for the v1.2.0 required fields.

---

## [2026-12-10]

### Added — New Encounter & Utility Templates (`templates/`)

#### Exams
- **`new-patient-exam.v1.json` (`NPE`, `v1.3.0`):** Dentist-focused comprehensive new patient exam (no vitals or hygiene scaling/cleaning tasks). Includes TMJ & Occlusion (`Angle Classification`, `Overbite %`, `Overjet mm`), periodontal & hard-tissue screening, radiographs, and a conditional Risks, Benefits & Alternatives (RBA) flowchart driven by `planned_tx_categories`.
- **`recall-exam.v1.json` (`REC`, `v1.1.0`):** Periodic/recall oral exam with interval history, oral cancer screening, periodontal/hard-tissue summary, radiograph logic, and conditional RBA flowchart based on follow-up plan.

#### Restorative & Prosthodontics
- **`crown-prep.v1.json` (`CRP`, `v1.0.0`):** Multi-tooth indirect preparation workflow (core buildup/post, gingival retraction, prescribed material/shade, provisionalization, digital scan/PVS impression).
- **`crown-delivery.v1.json` (`CRD`, `v1.0.0`):** Multi-tooth try-in, seating/contacts/margin verification, intaglio conditioning, cement/screw-retained protocol, excess cement cleanup, and delivery instructions.
- **`dentures-removable.v1.json` (`DEN`, `v1.0.0`):** Complete dentures, cast/acrylic RPDs, immediate dentures, and implant overdentures across all 6 stages (`Prelim Impressions + RBA`, `Final Impressions`, `Jaw Relation/VDO/Shade`, `Wax Try-In`, `Delivery`, and `Adjustment/Reline`).
- **`occlusal-appliance.v1.json` (`NGD`, `v1.0.0`):** Nightguards, TMD splints, anterior deprogrammers, and athletic mouthguards across `Scan/Impression + RBA`, `Delivery & Equilibration`, and `Follow-Up/Adjustment`.

#### Endodontics
- **`root-canal-therapy.v1.json` (`RCT`, `v1.1.0`):** Supports single-visit RCT, two-visit pulpectomy/obturation, and retreatment with a repeatable `canals` log (canal, reference point, working length mm, MAF). Pre-configured in `F2` with **Dentsply K-files** (glide path), **Dentsply WaveOne Gold** rotary (`Small`, `Primary`, `Medium`, `Large`), **WaveOne Gold GP master cones**, **Kerr Sealapex** sealer, and **Dentsply heated backfill**.

#### Oral Surgery & Implants
- **`extraction-oral-surgery.v1.json` (`EXT`, `v1.0.0`):** Multi-tooth simple and surgical extractions (flap/ostectomy/sectioning), socket curettage, ridge preservation/hemostatics, sutures + count, sinus precautions, and surgical RBA/consent.
- **`implant-placement.v1.json` (`IMP`, `v1.0.0`):** Multi-site implant surgery covering CBCT/surgical guide verification, pre-op antibiotic prophylaxis, implant system/dimensions, insertion torque (`Ncm`), bone graft/sinus lift, 1-stage vs. 2-stage closure, and sutures.
- **`implant-followup.v1.json` (`IMF`, `v1.0.0`):** Covers `1–2 Week Post-Op / Suture Removal`, `3–4 Month Integration Check / Stage 2 Uncovery / Crown Scan`, and `Routine Implant Maintenance`.

#### Orthodontics
- **`invisalign-initial.v1.json` (`INI`, `v1.0.0`):** Supports `Initial Consult & Records` (`iTero scan`, photos, Pan/Ceph, `OB%`/`OJ mm`, Invisalign RBA) and `Initial Aligner Delivery` (`attachment bonding`, `IPR`, `Tray #1` fit & wear schedule).
- **`invisalign-followup.v1.json` (`INF`, `v1.0.0`):** Monthly/progress checks covering wear compliance, ClinCheck tracking, attachment maintenance/rebonding, IPR, tray dispensing, and conditional RBA for refinement or retention.

#### Sedation (Ontario / RCDSO)
- **`minimal-sedation-ontario.v1.json` (`SED`, `v1.2.0`):** RCDSO-compliant Minimal Sedation record supporting **Nitrous Oxide/Oxygen** (>=5 min 100% O₂ flush) or **single-dose Oral Minimal Sedation** (no concurrent N₂O, mandatory responsible adult escort, 18–24h no-driving warnings). Includes ASA status, pre-op baseline BP/HR/SpO₂/RR, repeatable intra-op `HR/SpO₂/RR/LOC` monitoring checkpoints, LA MRD check, **Ramsay Sedation Score (1–6) at discharge**, and fitness-for-discharge criteria.

#### Other / Utility
- **`sterilization-packages.v1.json` (`STE`, `v1.0.0`):** Repeatable sterilization log capturing **Item** (`Basic kit`, `Restorative kit`, `Extraction kit`, `Endo kit`, `Handpieces`, `Bur block`, `Endo block`, `Bite block`, `Tooth Slooth`, `Rinns`, `Cord packer`, plus custom `Other`), **Sterilization Date**, and **Load #**.
- **`informed-consent.v1.json` (`CON`, `v1.0.0`):** Standalone general informed consent & RBA template covering all clinical procedures above, SDM/capacity verification, non-treatment risks, fees/timeline, and written/verbal confirmation.

---

### Updated — Existing Templates (`templates/`)
- **`emergency-exam.v1.json` (`EMG`, `v1.2.0`):**
  - Added conditional RBA flowchart triggered by `plan_actions` (`RCT`, `Extraction`, `Restorative/Palliative`, `Rx`, `Referral`).
  - Added free-text `clinical_findings_notes` and expanded `clinical_findings` options (crack lines, lost restorations, pulp exposure, purulence, pericoronitis, soft tissue trauma, trismus/lymphadenopathy).
  - Added optional `bite_test` (Tooth Slooth) and `mobility_test`, plus non-pulpal emergency diagnoses (`alveolar osteitis`, `pericoronitis`, `periodontal abscess`, `cracked tooth`, `soft tissue trauma`) and `dx_notes`.
- **`direct-restoration.v1.json` (`RES`, `v1.2.0`):**
  - Added optional second/combination local anesthetic support (`la_second_used` $\rightarrow$ `la2_agent`, `la2_carpules`, `la2_technique`) for multi-agent anesthesia (e.g., Lidocaine block + Articaine infiltration).
  - Added non-carious prep/assessment options (`NCCL / Abrasion / Abfraction`, `Direct composite veneer / Esthetic`, `Fractured tooth / defective filling — no caries`) and tailored `O:` phrasing for esthetic/veneer cases.

---

### Changed — Application Core & UI (`src/`)
- **`src/core/renderer.ts`:**
  - Extracted `renderSoapSections` and added `renderCombinedSoapNote` to merge multiple templates (`Primary + Add-On`) by `S: / O: / A: / P:` section headers while deduplicating `Med Hx:` lines and keeping `renderSoapNote` backward-compatible.
- **`src/core/composer.ts` *(new)*:**
  - Added multi-template encounter composition (`CombinedWorkflowSession`), strict-TypeScript verified against `src/core/types.ts`.
  - Implemented `attachAddOnTemplate`, `bootstrapProcedureFromSedation`, `syncAddOnFromPrimary` (auto-syncing `med_hx`, `la_agent`, `la_carpules`, estimated LA `mg`, and `dental_procedure_performed`), `getAddOnVisibleNodes`, `getCombinedMissingFields`, and `renderSessionSoapNote`.
- **`src/components/AsclepiusBackdrop.tsx` & `src/components/AsclepiusBackdrop.css` *(new)*:**
  - Added an atmospheric dark-slate glass backdrop to the encounter launcher featuring a fine-line glowing emerald **Staff of Asclepius** SVG, harmonic waveform lines, and deterministic CSS `.wisp` cloud streaks (`prefers-reduced-motion` supported).
- **`src/App.tsx`:**
  - Grouped launcher templates into clinical categories (`Exams`, `Restorative & Prosthodontics`, `Endodontics`, `Oral Surgery & Implants`, `Orthodontics`, `Sedation`, `Other`) synced with `1–9`, `Shift+1–9`, `↑`/`↓`, `Enter`, and `/` group/keyword filtering.
  - Integrated `AsclepiusBackdrop` on the launcher screen.
  - Wired up `composer.ts` with **`F4` (`+ Add Sedation` / `Remove Sedation`)** on procedures and **`+ Link Procedure...`** bootstrapping when starting in `SED`.
  - Upgraded `number_stepper` to keep `1–8` shortcuts when `max <= 10` (e.g., LA carpules) and render a direct numeric `<input type="number">` when `max > 10` (e.g., HR, SpO₂, working length, insertion torque, overbite %).