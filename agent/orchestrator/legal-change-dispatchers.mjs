/* ============================================================
   agent/orchestrator/legal-change-dispatchers.mjs — the LEGAL_CHANGE dispatchers,
   WRITTEN AND NOT ACTIVATED (Track M automation S3, S3.5; G10)

   docs/ORCHESTRATOR.md: «a dispatcher is a function that actually
   runs a specialist», and the Orchestrator wires none by default.
   WHY NOT agent/orchestrator/dispatchers.mjs, the path the S3 prompt
   names: agent/production/readiness.mjs `production_dispatcher_wired`
   measures that path by its existence, and docs/ROADMAP-v2.md §8 (6 Nov
   2026) keeps it uncreated and that condition blocking. A file there
   would have passed the condition with nothing wired. The author chose
   this name instead (§8, «Track M automation S3: where the LEGAL_CHANGE
   dispatchers live», 6 Dec 2026).

   This module builds the three a LEGAL_CHANGE workflow needs to run
   on the snapshot store — and NOTHING IN THIS REPOSITORY CALLS IT
   outside the suite that tests it (agent/detector/store/selftest.mjs
   asserts it: no module, CLI, workflow or page imports this file).
   Activating dispatchers is a decision the architecture leaves to the
   author (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §E.3, item 17;
   docs/ORCHESTRATOR.md §12), and the S3 prompt says «si scrivono e
   non si attivano».

   THE STAGES OF LEGAL_CHANGE (agent/orchestrator/workflows.mjs), AND
   WHAT EACH DISPATCHER DOES:

     detect          regulatory-change-detector → StoreDetector over
                     the snapshot store, impact NOT assessed here: a
                     change detected is not a change confirmed.
                     Offers its RegulatoryChange records; the DataGaps
                     it writes go to the record store, because the
                     stage's grant is RegulatoryChange alone.
     verify          legal-verifier → NamingCheck, for each change
                     handed in: does the relating act's stored text
                     name the act? A different agent (H3), a second
                     channel. Offers VerificationRecords; a DataGap
                     for a text the store does not hold goes to the
                     record store (the grant is VerificationRecord).
     assess_impact   regulatory-change-detector → Detector.assess for
                     each change whose check came back `confirmed`.
                     A change the check did not confirm gets no
                     impact assessment, and the report says so.

   `editorial_impact` has no dispatcher here, so the stage is
   `not_dispatched`, the gates after it are `not_reached`, and the
   workflow stops at `human_review_required` with that stage named
   among the reasons (LEGAL_CHANGE never completes without a person in
   any case) — the true answer while nothing reads the brief's prose
   for this change. Measured in the suite, 6 Dec 2026.

   The three share one closure per run (`state`), because the
   Orchestrator hands a dispatcher the records of the stage before and
   nothing else (least privilege at the call): assess_impact is handed
   the VerificationRecords, and needs the changes they checked.
   ============================================================ */

import { StoreDetector } from '../detector/store/detect.mjs';
import { NamingCheck } from '../verifier/naming.mjs';
import { rowOf } from '../detector/store/delta.mjs';

export { rowOf };

/**
 * @param {{tracer:object, records:object, store:object, corpus:object, asOf:string, simulated?:boolean}} deps
 * @returns {{dispatchers:object, state:object}}
 */
export function legalChangeDispatchers({ tracer, records, store, corpus, asOf, simulated = false }) {
  const state = { detection: null, changes: new Map(), checks: new Map(), not_assessed: [] };
  const detector = new StoreDetector({ tracer, records, store, corpus, asOf, simulated });
  const naming = new NamingCheck({ tracer, records, store, simulated });

  const dispatchers = {
    'regulatory-change-detector': async ({ grant, span, event, inputs }) => {
      if (grant.stage === 'detect') {
        const celex = Array.isArray(event?.payload?.celex) ? event.payload.celex : null;
        state.detection = await detector.run({ celex, assess: false });
        for (const c of state.detection.changes) state.changes.set(c.change_id, c);
        return { records: state.detection.changes };
      }
      if (grant.stage === 'assess_impact') {
        const out = [];
        for (const v of inputs) {
          const change = state.changes.get(state.checks.get(v.verification_id));
          if (!change) continue;
          if (v.verdict !== 'confirmed') {
            state.not_assessed.push({ change_id: change.change_id, verification_id: v.verification_id, verdict: v.verdict, why: 'The independent check did not confirm that the relating act names this one; what an unconfirmed change reaches is not assessed.' });
            continue;
          }
          const a = detector.detector.assess(span, change, { derived_from: [v.verification_id] });
          if (a) out.push(a);
        }
        return { records: out };
      }
      throw new Error(`no LEGAL_CHANGE dispatcher for the detector at stage "${grant.stage}"`);
    },

    'legal-verifier': async ({ span, inputs }) => {
      const out = [];
      for (const change of inputs) {
        if (change?.contract !== 'RegulatoryChange') continue;
        const row = rowOf(change);
        const subject = change.affected_entities?.find((e) => e.kind === 'instrument')?.id ?? null;
        const related = corpus.instrumentById.get(subject)?.celex ?? null;
        if (!row.celex || !related) continue;
        const { verification } = naming.check(span, { relating: row.celex, related, relation: row.rel, subject, change_id: change.change_id });
        state.checks.set(verification.verification_id, change.change_id);
        out.push(verification);
      }
      return { records: out };
    },
  };
  return { dispatchers, state };
}
