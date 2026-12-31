# Doublecheck spec

## Goal
Deliver the round-3 concept brief for site-derived defaults in the Direct Restoration template — one `teeth` array emitted at two positions with keys unchanged, typed > derived > preset precedence, a separate provenance record joined into the skip set, load-time rule validation — plus the template data corrections now approved: the bulk-fill option, the cotton-rolls isolation default, the Filtek Supreme Flowable brand, and the corrected brand and placement defaults, so a default composite note is clinically coherent. No engine implementation in this round.

## Scope
In scope: rewriting concepts_brief.md to the view design and corrected non-goals; the template data corrections approved this session (bulk-fill option v1.4.0, cotton-rolls isolation v1.5.0, Filtek Supreme Flowable brand and de-branded type text v1.6.0, brand and placement preset defaults v1.7.0); the changelog entry; and the test assertions covering the corrected material lines. Out of scope: implementing the view step, the derived-value engine, the condition operators, the rule block, the provenance UI, rebuilding dist, and comparing templateVersion at load.

## Acceptance criteria
1. The brief records the decided ordering as one `teeth` array emitted twice, with node keys unchanged, and documents the withdrawn two-group split as an alternative with its measured cost. 2. The brief separates decisions taken from decisions still open and states the override-rate falsifier. 3. After the v1.7.0 preset changes, `npx vitest run --pool=threads` passes 5/5 and `tsc --noEmit` exits 0, and the default composite line reads `3M Filtek Supreme Flowable (…, Shade A2) — …; Bulk-fill light-cured.` with no test asserting an incremental technique against a bulk-fill material. 4. The brief records the remaining gaps — no engine work, stale `dist/`, unset Author, no load-time validation — rather than claiming they are fixed.

## Failure modes
A brief that excludes what the dentist did not exclude (corrected; only voice is excluded). A note clause naming a product the clinic does not stock, or pairing a bulk-fill material with an incremental technique (corrected at the preset level, v1.7.0; verified by test). An unknown option value printing as raw text in the note — observed live this session, still unguarded in the renderer, recorded as an open risk. A rule that never fires being indistinguishable from an intended abstention — recorded; requires load-time validation before any rule ships. A spec amended after the edits it describes — disclosed rather than papered over.

## Priorities
Correctness of the recorded clinical statement over speed; an honest record over a tidy narrative; loud failure over silent omission; stated practice facts over inferred defaults. Where a time-saving claim conflicts with the arithmetic, the arithmetic wins.

## Non-goals
Voice or spoken input — the only exclusion the dentist stated. Still open: launcher phrase parsing, rules for other templates, deriving carpule count or second anesthetic (D6), multi-tooth policy (D8), and the view step itself.
