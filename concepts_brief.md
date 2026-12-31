# Derived Defaults from the Tooth Number

* **Author:** (not set — this project has no `git config user.name` and no `GIT_AUTHOR_NAME`; confirm the name to fill this line in)
* **Date:** 2026-12-11 (round 3 — supersedes the round-2 brief; the two-group split is withdrawn)

## Overview

Today the app is arch-blind: after the standard preset, tooth 16 and tooth 36 produce the same encounter. The questions asked are `la_carpules`, `la_technique`, `la_second_used`, `tooth_fdi`, `surfaces`, `composite_type`, `shade` ([tests/workflow.test.ts:51](tests/workflow.test.ts:51)), and the anesthetic agent is filled as `lido_2_100k` before the tooth is known ([templates/direct-restoration.v1.json:18](templates/direct-restoration.v1.json:18)).

The design fills the answers that are properties of the site instead of asking them, and leaves what the practice varies on as questions. Rules as stated by the dentist:

| Condition (testable expression) | Field | Value |
|---|---|---|
| `tooth_fdi` quadrant ∈ {1,2} (maxillary) | `la_agent` | `arti_4_200k` |
| `tooth_fdi` quadrant ∈ {1,2} | `la_technique` | `["infiltration"]` |
| `tooth_fdi` quadrant ∈ {3,4} (mandibular) | — | no derivation; the questions are asked |
| second digit of `tooth_fdi` ≥ 4 (posterior) | `composite_type` | `bulk_fill_packable` |
| `surfaces` has two or more members | `composite_type` | `bulk_fill_packable_flow_liner` |
| `surfaces` has two or more members | `placement_technique` | open: `bulk_fill` or `bulk_fill_capped` |
| any tooth | `isolation` | `cotton_rolls` (already shipped) |
| any tooth | `shade` | always asked |

"Mandibular is never defaulted" scopes the **anesthetic** fields only. A mandibular posterior tooth still gets the material rules. That distinction was ambiguous in round 2 and is settled here.

**Worked trace, tooth 16 with surfaces M/O/D (maxillary, posterior, multi-surface):**
asked — `tooth_fdi`, `surfaces`, `la_carpules`, `la_second_used`; derived — `la_agent = arti_4_200k`, `la_technique = ["infiltration"]`; preset-filled and skipped — consent, anesthesia yes, topical, isolation, matrix, excavation, material, type (`bulk_fill_packable_flow_liner`), body brand (`filtek_one_bulk`), liner (`filtek_supreme_flow`), bonding, placement (`bulk_fill`), shade (`A1`), finishing, verification, post-op, next visit.

Two questions left the standard flow in v1.9.0: `shade` defaults to A1, and `composite_type` defaults to the two-material type. The preset is unconditional, so a single-surface or anterior restoration opens with the same defaults and is corrected in place; the rule that would choose the type from position and surface count is still not implemented.

**Worked trace, tooth 36 with surfaces O (mandibular, posterior, single surface):**
asked — `tooth_fdi`, `surfaces`, `la_carpules`, `la_agent`, `la_technique`, `la_second_used`, `shade`; derived — `composite_type = bulk_fill_packable`; preset-filled — as above except the anesthetic fields, which must be removed from the preset for the mandibular questions to exist at all.

**How the ordering is achieved without splitting the data.** Round 2 proposed two index-linked groups. Three reviewers measured that shape at roughly 220–280 changed lines across seven files, because a `teeth` field's condition and render scope is built from its own item only ([workflow.ts:68](src/core/workflow.ts:68), [renderer.ts:130](src/core/renderer.ts:130)) and would have had to learn to join across groups. That shape is withdrawn. The decided shape is **one stored `teeth` array, presented twice**: a view step emits `tooth_fdi` and `surfaces` ahead of the anesthesia block, the original step emits the remaining fields after it, and every node key stays `teeth.<index>.<field>`. No cross-group scope exists, so the matrix question, the `A:` block's `requireFields`, the note's repeat blocks, the preset group defaults, and the composer's site probe keep working unchanged. Only the order of the questions changes.

## Analysis

**The view step is a navigation feature, not a storage feature.** `getVisibleNodes` walks `template.steps` in order ([workflow.ts:54](src/core/workflow.ts:54)); a step that declares `viewOf: "teeth"` with a field list emits those fields for each item at that position. The base step emits the fields the view did not claim. The engine must therefore learn one rule: a group's fields can be presented in two places, and the add action is emitted once, at the first position. The validator must prove the split is complete — every field presented exactly once, `minItems`/`maxItems` equal.

**The current order is wrong for more than aesthetics.** Because anesthesia precedes the tooth, no anesthetic rule can fire on the normal path, and the preset asserts lidocaine for mandibular teeth today. Moving the tooth question ahead is a prerequisite for the anesthetic half, not a convenience.

**Derived values must be skipped to remove questions, and retracted to stay honest — two different mechanisms.** The only thing that keeps a question out of the queue is the skip set ([workflow.ts:57](src/core/workflow.ts:57)). A derived value held only in a side map would still be asked, so the two questions this feature removes would not be removed. The workable split: the skip set is the union of preset-filled keys and derived keys, while the *provenance record* is a separate map (`ruleId`, `value`, `status`, inputs, template version) and `pruneHiddenAnswers` keeps its preset-only exemption. Retraction deletes derived keys explicitly; it must never delete a preset key or a typed one.

**Precedence is three-way.** `presets.standard` already writes `la_agent: lido_2_100k` ([template:18](templates/direct-restoration.v1.json:18)) and, as of v1.7.0, `placement_technique: bulk_fill` ([template:31](templates/direct-restoration.v1.json:31)), and `applyPreset` fills only `undefined` keys ([workflow.ts:186](src/core/workflow.ts:186)). The ladder is **typed > derived > preset**; the preset rung is resolved by lookup from the template at recompute time, never read back from `presetFilledKeys`, which is navigation state.

**One recompute pass, attached to the funnel that already exists.** Four of the five writers already end in `pruneHiddenAnswers` ([workflow.ts:141](src/core/workflow.ts:141), [:208](src/core/workflow.ts:208), [composer.ts:119](src/core/composer.ts:119), [:175](src/core/composer.ts:175)); `addGroupItem` is the only writer that does not ([workflow.ts:223](src/core/workflow.ts:223)). A single `applyDerivedDefaults(template, state) → state` called at the end of that funnel, plus one call in `addGroupItem`, is one hook and one line, not five call sites. It must run *after* pruning, and no rule may target a field whose `visibleWhen` is false — that must be a load error, or the write is deleted a moment later.

**The condition language cannot express any of the rules' predicates.** `evaluateCondition` supports `equals`, `notEquals`, `in`, `containsAny` ([conditions.ts:18](src/core/conditions.ts:18)). There is no quadrant test, no position-within-quadrant test, and no cardinality test. Two operators are needed — a tooth-site predicate (quadrant, posterior) and a count predicate (length ≥ n) — added to the one evaluator that navigation, pruning and the renderer already share ([workflow.ts:56](src/core/workflow.ts:56), [renderer.ts:99](src/core/renderer.ts:99)). A rule-local grammar would create a second dialect to validate and to keep in step forever.

**Rules that never fire are indistinguishable from the intended "ask instead" branch.** `validateTemplate` resolves nothing today: it never checks `visibleWhen` targets, note placeholders, preset keys, or option values ([validator.ts:20](src/core/validator.ts:20)), and templates are read from disk per request ([server.mjs:32](server.mjs:32)) with `templateVersion` compared to nothing. A renamed field, a renamed option, or a stale template next to a new bundle all produce the same observable result as a deliberate abstention. The rule block must be validated at load against one field/option index, and the same pass should validate the existing dangling-reference classes, or the gate will be trusted for the new feature and not for the old ones.

**A two-surface restoration uses two materials, so the template needed two fields.** A flowable liner and a bulk-fill packable body are different products. Until v1.8.0 the template had one brand field, which is why every single-brand proposal in this session was wrong. The template now carries `liner_brand` (Filtek Supreme Flowable, shown only for the flow-liner types) and `composite_brand` for the body (Filtek One Bulk Fill), plus a `- Liner:` note line before the material line. A default two-surface note prints:

```
- Liner: 3M Filtek Supreme Flowable.
- Material: Composite resin — 3M Filtek One Bulk Fill (Bulk-fill packable, Shade A2) — Selective enamel etch + universal bond; Bulk-fill light-cured.
```

For a single-surface restoration the liner field stays hidden and no liner line is printed. What the rule still has to do is choose `composite_type` — and with it whether a liner applies — from position and surface count.

**Clinical-record risk, stated plainly.** A derived anesthetic is a statement about what was injected, written without the dentist's keystroke. The note is the only artifact that leaves the app; derived values must be visible before the note is copied, attributable to a rule with its inputs, and removable. The ADR forbids the app making clinical decisions ([ADR.md:35](ADR.md:35)) and requires unsupported statements to be avoided ([ADR.md:113](ADR.md:113)); the only defensible position is that these are stated practice facts, entered once by the dentist, applied mechanically, and visible on review.

**Multi-tooth is not solved.** With two teeth in different arches, an encounter-level anesthetic cannot satisfy both. The recommendation, attached to open item D8 rather than decided here, is to derive nothing when a group has more than one item and let the questions be asked; aggregation ("derive only when every tooth agrees") is more logic than the first version needs.

## Goals vs. Non-Goals

* **In-Scope Goals:** derive answers that are properties of the site (anesthetic agent and technique by arch, material type by position and surface count); ask rather than guess where the practice varies; make every derived answer visible, attributable, and removable before the note is copied; validate rules and their targets when the template loads; leave the rendered note unchanged when no rule applies.
* **Out-of-Scope Non-Goals:** voice or spoken input is excluded from **this design round** — not from the product. It remains a future idea, not a rejected one. Learned or adaptive defaults, and rules that infer findings or diagnoses, are excluded by the ADR (§3 and §4.5), not by a practice decision. Left open rather than excluded: launcher phrase parsing, rules for templates other than direct restoration, deriving the carpule count or second anesthetic (D6), and deriving across multiple teeth (D8).

## Alternatives Weighed

* **Two index-linked groups (`sites` + `teeth`).** Withdrawn after round 3: measured at roughly 220–280 lines across seven files, it requires cross-group scope in `getVisibleNodes`, `pruneHiddenAnswers`, the renderer and the missing-field report, plus a paired add/remove and an alignment invariant with no owner.
* **Moving the whole `teeth` group ahead of anesthesia.** Rejected by the dentist: it also moves material and shade ahead of the anesthetic.
* **Emitting one encounter-level site field ahead of anesthesia and keeping the group.** Rejected: the group still needs the tooth for multi-tooth work, so the question is asked twice.
* **A second preset (`standard_max`) instead of rules.** Rejected as the whole answer: it cannot express the surface-count rule, and it turns the arch into a keystroke the dentist must remember.
* **Voice and one-phrase encounter start (round 1).** Excluded from this design round, not rejected as a product idea: it optimised keystrokes, and the measured cost is decisions, not keystrokes.
* **Mutation hooks on each write path.** Rejected: five writers, and a missed one leaves stale derived values.
* **Derived keys inside `presetFilledKeys` with no separate record.** Rejected: pruning exempts that set, so a derived anesthetic would survive a tooth change from 16 to 36.
* **Duplicating `tooth_fdi` into both groups.** Rejected: two writable copies of a clinical fact, and nothing in the validator prevents it.

## Key Decisions & Staging for Next Steps

**Decided:**
1. **Ordering:** one `teeth` array emitted twice — tooth and surfaces before anesthesia, the remaining fields after. Keys unchanged.
2. **Precedence:** typed > derived > preset.
3. **Material brand:** the posterior rule writes `composite_brand = filtek_supreme_flow`; the brand option exists; the `bulk_fill_packable_flow_liner` type text no longer names a brand, so no clause names two products.

**Still open:**
4. **D3 — preset cleanup timing.** `la_agent` must leave the `standard` preset for the mandibular branch to exist; doing that before the rules ship means the agent is asked on every note.
5. **D4 — material scope.** Whether the multi-surface rule applies to posterior composite restorations only (excluding NCCL, veneers, temporaries, anterior). The placement value is settled: `bulk_fill` is now the preset default, so a bulk-fill material no longer prints an incremental technique.
6. **D5 — primary dentition.** Quadrants 5–8 pass the validator ([validator.ts:9](src/core/validator.ts:9)); derive or refuse.
7. **D6 — carpule count and second anesthetic.** Recommendation: keep both asked.
8. **D7 — view step details.** The exact field list the early view presents, its section label, and which position owns the add action.
9. **D8 — multi-tooth policy.** Whether to derive nothing when the tooth group holds more than one item, or to derive only when every tooth agrees. Recommendation: derive nothing in the first version.

**Staging:**

0. **Capture a golden note from the current code, before any edit.** The existing fixture's rendered note, byte-exact, including the `Tx —` headers, the matrix line and the isolation line. Every later stage must reproduce it when no rule applies. A golden captured after a change proves nothing.
1. **The view step:** schema property, field emission in `getVisibleNodes`, one add action, cursor on the new tooth, validator checks (fields presented exactly once, `minItems`/`maxItems` equal). Note must be byte-identical; the only intended change is question order.
2. **Operators:** tooth-site and count predicates added to `evaluateCondition`, with tests for each.
3. **Recompute and provenance:** derived keys joined into the skip set, a separate record, retraction on condition change, one call site at the existing prune funnel plus `addGroupItem`.
4. **Rule block and load-time validation:** declared site source, priority, target, value, reason; every field id, option value and operator resolved at load; fail loudly.
5. **Rules, one target at a time:** `composite_type` first, then the brand and placement partner, then the anesthetic pair (which needs stage 0's `la_agent` removal from the preset).
6. **Review surface:** mark derived answers in the question card and the review screen; correct the F3 label, which today says "Show/Skip Presets" while controlling a broader set.
7. **Instrumentation:** count questions asked, derived writes, and overrides per note. Falsifier stated in advance: if more than roughly one in five derived values is corrected, the rule is wrong and its saving is spent correcting it.

**Rollback:** templates are read from disk per request while the UI ships as a prebuilt bundle ([server.mjs:8](server.mjs:8), [:32](server.mjs:32)), so the two can roll back independently and silently. Either the renderer must accept both shapes for one release, or `schemaVersion` must rise so an old bundle rejects the new template loudly. The template file, the code, the golden, and the rebuilt bundle should ship together.

**Known gaps at this point, stated rather than implied:**

0. **Status: the engine is deferred, by decision, on 2026-12-11.** A complete note — launcher to copied text — now takes 8–10 seconds, down from 20–30, and that gain came entirely from preset data (v1.4.0–v1.9.0), not from the engine. At that speed the rules engine's remaining value is the anesthetic half only, roughly two to three seconds, against ~270–360 production lines plus a new state mechanism and one silent failure class (stale derived values). The decision is to hold. What would bring it back: per-note time rising again, single-surface or anterior corrections becoming frequent, or a second template needing the same derived answers.

1. **No engine work has been done.** The view step, the two condition operators, the derived-value pass, the provenance record and the rule block are design only.
2. **The served bundle is stale.** `dist/` was last built at `RES v1.3.0`; the template is at `v1.7.0`, and nothing compares `templateVersion` at load, so the app silently serves older template data.
3. **The Author line is unset.** This project has no git identity to draw it from.
4. **No rule ships without load-time validation.** Today `validateTemplate` resolves no field, preset, `visibleWhen` or note placeholder, and an unknown option value prints the raw identifier into the note.
5. **The material rule is not implemented.** The preset now carries a coherent default (Flowable brand, bulk-fill placement), but nothing chooses the type from position or surface count yet.
