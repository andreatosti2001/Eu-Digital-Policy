/* ============================================================
   agent/cellar/acquire.mjs — the Cellar connector (Track M S1)

   For each CELEX the watchlist derives from data/: the manifestation
   Cellar serves, and the answers of the two recorded SPARQL queries,
   each as a DocumentSnapshot — or, where the retrieval was refused,
   failed, cut, or found nothing, as a DataGap. Then an AgentRun.

   WHAT IT DOES NOT DO, and has no code path for:

     · read the text. A snapshot records which bytes came back from
       where; nothing here parses an Article, a date or a status, so
       nothing here can state what a law says;
     · say "unchanged". previous_sha256 is the SHA-256 of the previous
       check in the history it is handed, and null where it is handed
       none or the history holds none: null is "nothing to compare
       with";
     · write. Records leave through agent/schemas/gateway.mjs, which
       validates them, into the RecordStore it is given — by default
       agent/records/, git-ignored. It never opens data/ for writing,
       and it keeps no bytes itself: given a history
       (agent/snapshots/record.mjs, Track M S2, 5 Dec 2026), it hands
       each snapshot's bytes to it, and the snapshot store keeps them;
     · turn a failure into nothing. Every request that did not end in
       a complete 200 becomes a DataGap(retrieval_blocked), named by
       its CELEX and what was asked, with the reason the transport
       gave (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.5).

   Spans: cellar.watchlist, cellar.retrieve (one per CELEX),
   cellar.sparql (one per query and CELEX), under one agent run.
   ============================================================ */

import { isoOf } from '../observability/ids.mjs';
import { emit } from '../schemas/gateway.mjs';
import { IdMinter } from '../schemas/identity.mjs';
import { celexKey } from '../schemas/contracts/document-snapshot.mjs';
import { deriveWatchlist, loadData } from './watchlist.mjs';
import { resolveManifestation, CELLAR_BASE, CELLAR_HOST } from './resolve.mjs';
import { ask, QUERY_IDS, QUERIES, SPARQL_ENDPOINT } from './sparql.mjs';
import { relationDelta, isUnrecorded } from '../detector/store/delta.mjs';

export const CELLAR_AGENT = 'cellar-connector';

/** The limits of a live run: Cellar's documents have measured up to 1.7 MB (docs/V2C-17-19-READING.md), so
 *  the cap is far above that; a body past it is still refused, never cut. */
export const LIVE_LIMITS = Object.freeze({
  max_bytes: 32 * 1024 * 1024,
  timeout_ms: 60000,
  delay_ms: 1000,
  backoff_ms: 2000,
  user_agent: 'EuDigitalPolicyCellar/0.1 (research; read-only; contact via repository)',
});

export const LIVE_OPTIONS = Object.freeze({ base: CELLAR_BASE, endpoint: SPARQL_ENDPOINT, allowed_hosts: [CELLAR_HOST] });

const empty = () => ({ fact: [], inference: [], interpretation: [], unresolved: [] });

/**
 * M-2 (S10.3): the relating acts of this run's A1 candidates whose text this run did not retrieve, each as an entry the
 * agent can retrieve. A candidate is an `amends` or `repeals` row of a relations-v1 answer that data/ does not record as an
 * edge (agent/detector/store/delta.mjs relationDelta, the detector's own reading); its relating act is the row's CELEX.
 * The rows are the endpoint's metadata; nothing here reads a text.
 */
export function relatingActsOf({ db, answers, retrieved = new Set() }) {
  const out = new Map();
  for (const a of answers) {
    for (const e of relationDelta({ db, celex: a.celex, rows: a.rows }).entries) {
      if (!['amends', 'repeals'].includes(e.row.rel) || e.recorded === 'not_compared' || !isUnrecorded(e)) continue;
      const c = e.row.celex;
      if (retrieved.has(c) || out.has(c)) continue;
      out.set(c, { celex: c, from: e.subjects.map((id) => ({ kind: 'relation', id, path: `the relations-v1 answer for ${a.celex} (${a.snapshot_id})`, field: `row «${e.row.rel},${c}»`, cited_by: [] })) });
    }
  }
  return [...out.values()];
}

export class CellarAgent {
  /**
   * @param {{tracer:object, transport:object, store:object, db?:object, options?:object, attempts?:number}} deps
   *   options  { base, endpoint, allowed_hosts } — LIVE_OPTIONS by default
   *   history  a SnapshotHistory (agent/snapshots/record.mjs): previous_sha256 and structure are read from it,
   *            and each snapshot's bytes handed to it. Without one, both stay null and nothing is kept (S1).
   */
  constructor({ tracer, transport, store, db, options = LIVE_OPTIONS, attempts = 3, history = null }) {
    this.tracer = tracer;
    this.transport = transport;
    this.store = store;
    this.db = db ?? null;
    this.options = options;
    this.attempts = attempts;
    this.simulated = transport.simulated === true;
    this.history = history;
    this.ids = new IdMinter();
  }

  #now() { return isoOf(this.tracer.clock.now()); }

  #envelope(contract, span, over = {}) {
    return {
      contract,
      contract_version: 1,
      agent: CELLAR_AGENT,
      created_at: this.#now(),
      affected_entities: [],
      evidence: [],
      epistemic: empty(),
      trace_ref: { trace_id: span.trace_id, span_id: span.span_id, run_id: span.run_id },
      simulated: this.simulated,
      ...over,
    };
  }

  #ship(span, record) {
    emit(span, record, { allowSimulated: this.simulated });
    this.store.write(record);
    return record;
  }

  /** The records the CELEX was derived from — watched, not changed. */
  #entities(entry) {
    return entry.from.map((f) => (f.kind === 'relation' ? {
      kind: 'instrument', id: f.id, path: 'data/instruments.json', field: null,
      note: `Not on the watchlist: the relating act of an A1 candidate on ${f.id}, named by ${f.path} (M-2, S10.3). Read so the naming check can run; nothing changed.`,
    } : {
      kind: f.kind, id: f.id, path: f.path, field: f.field,
      note: f.kind === 'source'
        ? `Watched, not changed: its URL yields this CELEX by celexOf(); cited by ${f.cited_by.join(', ')}.`
        : 'Watched, not changed: the instrument carries this CELEX.',
    }));
  }

  #watchlistEvidence(entry) {
    const f = entry.from[0];
    if (f.kind === 'relation') {
      return {
        evidence_id: 'ev-watchlist', kind: 'agent_output', source_id: null, url: null,
        locator: `${f.path}, ${f.field}`, title: null, publisher: null, quote: null, retrieved_at: null, checksum: null,
        supports: 'supports:direct', role: 'primary', simulated: this.simulated,
      };
    }
    return {
      evidence_id: 'ev-watchlist',
      kind: 'dataset_record',
      source_id: f.kind === 'source' ? f.id : null,
      url: null,
      locator: f.kind === 'source' ? `data/sources.json ${f.id} .url, read by celexOf()` : `data/instruments.json ${f.id} .celex`,
      title: null, publisher: null, quote: null, retrieved_at: null, checksum: null,
      supports: 'supports:direct', role: 'primary', simulated: this.simulated,
    };
  }

  /* ---------------------------------------------------------- gaps */

  #gap(span, entry, { subject, discriminator, what, res }) {
    const blocked = res.blocked_by === 'egress_policy';
    const refused = res.blocked_by === 'allowlist';
    const why = res.truncated
      ? `The body was cut at the transport's limit: ${res.reason}. A partial document is not recorded.`
      : blocked
        ? `Refused before it reached the origin: ${res.reason}. This environment's egress policy, not a statement about the document.`
        : refused
          ? `Not followed: ${res.reason}.`
          : `${res.reason}${res.status ? ` (status ${res.status})` : ''}.`;
    const gap = this.#ship(span, this.#envelope('DataGap', span, {
      gap_id: this.ids.mint('gap', {
        kind: 'retrieval_blocked',
        entities: entry.from.map((f) => ({ kind: f.kind, id: f.id, path: null })),
        subject,
        discriminator,
      }),
      gap_kind: 'retrieval_blocked',
      absence_kind: 'null_not_researched',
      what_is_missing: what,
      why_open: why,
      closes_with: `A complete HTTP 200 for the same request, recorded as a DocumentSnapshot. Until then nothing about ${entry.celex} is known from this run — in particular not that it is unchanged.`,
      candidate_leads: [subject],
      blocking: false,
      first_seen_at: this.#now(),
      last_reviewed_at: null,
      state: 'open',
      closed_by: null,
      affected_entities: this.#entities(entry),
      evidence: [{
        evidence_id: 'ev-absent', kind: 'absent',
        source_id: null, url: null, locator: null, title: null, publisher: null,
        quote: null, retrieved_at: null, checksum: null,
        supports: null, role: 'unresolved', simulated: this.simulated,
      }],
      epistemic: {
        fact: [], inference: [], interpretation: [],
        unresolved: [{
          field: null,
          question: `What does Cellar serve for ${entry.celex}${discriminator === 'manifestation' ? '' : ` (${discriminator})`}?`,
          missing: 'The complete answer. Nothing was recorded, so nothing is asserted, and no previous hash is carried over as current.',
          absence_kind: 'null_not_researched',
          blocks: false,
        }],
      },
    }));
    /* Track M S2: a failure writes no object and moves no history; the history keeps it for the run record. */
    if (this.history) this.history.observeGap(gap, { celex: entry.celex, discriminator, on_demand: entry.from[0]?.kind === 'relation' ? 'M-2' : null });
    return gap;
  }

  /* ---------------------------------------------------------- snapshots */

  #snapshot(span, entry, got, { kind }) {
    const retrieved_at = this.#now();
    const middle = kind === 'sparql' ? got.request.query_id : got.language;
    const format = kind === 'sparql' ? 'sparql-csv' : got.format;
    const inference = [];
    const previous = this.history
      ? this.history.previous({ celex: entry.celex, kind, language: kind === 'sparql' ? null : got.language, format, query_id: kind === 'sparql' ? got.request.query_id : null })
      : null;
    const structure = this.history && kind === 'manifestation' ? this.history.structure(got.bytes, { format, language: got.language }) : null;
    const unresolved = previous ? [] : [{
      field: 'previous_sha256',
      question: `Has what Cellar serves for ${entry.celex} changed since an earlier retrieval?`,
      missing: this.history
        ? 'A previous check of the same CELEX, language and format: the history holds none. There is nothing to compare with, which is not "unchanged".'
        : 'A previous snapshot of the same CELEX, language and format. This run was given no history, so there is nothing to compare with, which is not "unchanged".',
      absence_kind: 'null_not_researched',
      blocks: false,
    }];
    if (kind === 'manifestation' && structure === null) {
      unresolved.push({
        field: 'structure',
        question: 'Does the manifestation carry ELI article ids, a legacy layout, or neither?',
        missing: 'This run was given no history, and so no extractor (agent/snapshots/extract.mjs). Nothing in this run reads the text.',
        absence_kind: 'null_not_researched',
        blocks: false,
      });
    }
    if (kind === 'manifestation') {
      const failed = got.tried.filter((t) => !t.ok && t.status === 404);
      if (got.language !== 'eng') {
        inference.push({
          field: null,
          statement: `No English expression answered for ${entry.celex} (404 to ${failed.filter((t) => t.language === 'eng').map((t) => t.format).join(' and ')}); it was asked in ${got.language === 'ita' ? 'Italian' : 'Italian, then French'}, and ${got.language === 'ita' ? 'Italian' : 'French'} answered.`,
          from: ['ev-retrieval'],
          method: 'The order the author decided for a corrigendum without an English expression: English, then Italian, then French (docs/ROADMAP-v2.md §8, «The corrigenda without an English expression»).',
        });
      }
      if (got.format === 'html') {
        inference.push({
          field: null,
          statement: `Cellar answered 404 to XHTML for ${entry.celex} in ${got.language}; the HTML manifestation was recorded instead.`,
          from: ['ev-retrieval'],
          method: 'XHTML first, HTML on a 404 to XHTML (agent/cellar/resolve.mjs).',
        });
      }
      if (got.listed) {
        inference.push({
          field: null,
          statement: `Cellar answered 300 listing ${got.listed.length} manifestation(s); DOC_1 was followed.`,
          from: ['ev-retrieval'],
          method: 'The recorded practice: follow the list\'s DOC_1 (docs/COVERAGE-READING-2026-12-04.md).',
        });
        const others = got.listed.filter((u) => !/\/DOC_1$/.test(new URL(u).pathname));
        if (others.length) {
          unresolved.push({
            field: null,
            question: `What do the other manifestations the 300 listed hold (${others.length})?`,
            missing: `A retrieval of each: ${others.join(', ')}. Not retrieved in this run.`,
            absence_kind: 'null_not_researched',
            blocks: false,
          });
        }
      }
    }
    const record = this.#envelope('DocumentSnapshot', span, {
      snapshot_id: `snap-${got.sha256.slice(0, 12)}-${celexKey(entry.celex)}-${middle}-${format}`,
      kind,
      celex: entry.celex,
      language: kind === 'sparql' ? null : got.language,
      format,
      request: got.request,
      redirects: got.redirects,
      manifestation_uri: got.manifestation_uri,
      retrieved_at,
      http_status: got.http_status,
      content_type: got.content_type,
      byte_length: got.byte_length,
      sha256: got.sha256,
      truncated: false,
      previous_sha256: previous?.sha256 ?? null,
      structure,
      rows: kind === 'sparql' ? got.rows : null,
      affected_entities: this.#entities(entry),
      evidence: [
        {
          evidence_id: 'ev-retrieval',
          kind: 'retrieved_document',
          source_id: null,
          url: got.manifestation_uri,
          locator: kind === 'sparql' ? `the CSV answer to ${got.request.query_id}` : 'the manifestation as served',
          title: null, publisher: null, quote: null,
          retrieved_at,
          checksum: got.sha256,
          supports: 'supports:direct',
          role: 'primary',
          simulated: this.simulated,
        },
        this.#watchlistEvidence(entry),
      ],
      epistemic: {
        fact: [
          { field: 'celex', statement: `The CELEX asked about, ${entry.celex}, is derived from ${entry.from.map((f) => `${f.path} ${f.id}`).join('; ')}.`, evidence_refs: ['ev-watchlist'] },
          { field: 'manifestation_uri', statement: `${got.byte_length} bytes were received from this address with HTTP ${got.http_status}${got.redirects.length ? ` after ${got.redirects.length} redirect(s)` : ''}.`, evidence_refs: ['ev-retrieval'] },
        ],
        inference,
        interpretation: [],
        unresolved,
      },
    });
    this.#ship(span, record);
    if (this.history) this.history.observe(record, got.bytes);
    return record;
  }

  /* ---------------------------------------------------------- run */

  /**
   * @param {{celex?:string[], all?:boolean, task?:string}} [opts]
   *   celex  ask about these CELEX only; each must be on the derived watchlist
   *   all    ask about every CELEX on it
   */
  async run({ celex = [], all = false, task = null } = {}) {
    const started_at = this.#now();
    const what = task ?? (all ? 'Retrieve every CELEX on the watchlist from Cellar, and ask the recorded SPARQL queries.' : `Retrieve ${celex.join(', ')} from Cellar, and ask the recorded SPARQL queries.`);
    const run = this.tracer.startRun({
      kind: 'agent',
      agent: CELLAR_AGENT,
      task: what,
      inputs: { celex, all, mode: this.simulated ? 'mock' : 'live' },
    });
    const snapshots = [];
    const gaps = [];
    const relationAnswers = [];
    let relating = [];
    try {
      /* 1 · the watchlist, derived */
      const wspan = run.startTool({ name: 'cellar.watchlist', inputs: { from: this.db ? 'the data given' : 'data/' } });
      const data = this.db ?? loadData();
      const derived = deriveWatchlist(data);
      const wl = { entries: derived.entries, findings: derived.findings, count: derived.entries.length };
      wspan.end({ status: 'ok', outputs: { celex: wl.count, findings: wl.findings.map((f) => f.kind) } });
      const byCelex = new Map(wl.entries.map((e) => [e.celex, e]));
      const unknown = celex.filter((c) => !byCelex.has(c));
      if (unknown.length) throw new Error(`not on the watchlist derived from data/: ${unknown.join(', ')}. The watchlist is the only source of a CELEX here.`);
      const targets = all ? wl.entries : celex.map((c) => byCelex.get(c));

      for (const entry of targets) {
        /* 2 · the manifestation */
        const span = run.startTool({ name: 'cellar.retrieve', inputs: { celex: entry.celex } });
        const got = await resolveManifestation(this.transport, entry.celex, { ...this.options, attempts: this.attempts });
        if (got.ok) {
          snapshots.push(this.#snapshot(span, entry, got, { kind: 'manifestation' }));
        } else {
          gaps.push(this.#gap(span, entry, {
            subject: got.url, discriminator: 'manifestation', res: got,
            what: `The manifestation of ${entry.celex} has not been recorded: no request ended in a complete HTTP 200 (${got.tried.map((t) => `${t.language}/${t.format} ${t.status ?? 'no answer'}`).join(', ') || 'nothing requested'}).`,
          }));
        }
        span.end({ status: got.ok ? 'ok' : 'failed', outputs: { ok: got.ok, status: got.status ?? got.http_status ?? null, language: got.language, format: got.format, sha256: got.sha256 ?? null, byte_length: got.byte_length ?? 0, requests: got.tried.length } });

        /* 3 · the recorded SPARQL queries */
        for (const query_id of QUERY_IDS) {
          const qspan = run.startTool({ name: 'cellar.sparql', inputs: { celex: entry.celex, query_id, query_sha256: QUERIES[query_id].query_sha256 } });
          const ans = await ask(this.transport, query_id, entry.celex, { ...this.options, attempts: this.attempts });
          if (ans.ok) {
            const snap = this.#snapshot(qspan, entry, ans, { kind: 'sparql' });
            snapshots.push(snap);
            if (query_id === 'relations-v1') relationAnswers.push({ celex: entry.celex, rows: ans.rows ?? [], snapshot_id: snap.snapshot_id });
          } else {
            gaps.push(this.#gap(qspan, entry, {
              subject: ans.request.url, discriminator: query_id, res: ans,
              what: `The answer of ${query_id} for ${entry.celex} has not been recorded.`,
            }));
          }
          qspan.end({ status: ans.ok ? 'ok' : 'failed', outputs: { ok: ans.ok, status: ans.status ?? ans.http_status ?? null, rows: ans.rows?.length ?? null, sha256: ans.sha256 ?? null } });
        }
      }

      /* 4 · M-2 (Track M automation S10, S10.3; docs/ROADMAP-v2.md §8, «Track M automation S10: M-2, built as measured»):
         the relating act of each A1 candidate of THIS run — an unrecorded amends/repeals row of a relations-v1 answer just
         recorded — whose text this run did not retrieve: its manifestation only, no SPARQL question for it. */
      relating = relatingActsOf({ db: data, answers: relationAnswers, retrieved: new Set(targets.map((t) => t.celex)) });
      for (const entry of relating) {
        const span = run.startTool({ name: 'cellar.retrieve', inputs: { celex: entry.celex, m2: true } });
        const got = await resolveManifestation(this.transport, entry.celex, { ...this.options, attempts: this.attempts });
        if (got.ok) snapshots.push(this.#snapshot(span, entry, got, { kind: 'manifestation' }));
        else {
          gaps.push(this.#gap(span, entry, {
            subject: got.url, discriminator: 'manifestation', res: got,
            what: `The manifestation of ${entry.celex}, the relating act of an A1 candidate (M-2), has not been recorded: no request ended in a complete HTTP 200 (${got.tried.map((t) => `${t.language}/${t.format} ${t.status ?? 'no answer'}`).join(', ') || 'nothing requested'}).`,
          }));
        }
        span.end({ status: got.ok ? 'ok' : 'failed', outputs: { ok: got.ok, status: got.status ?? got.http_status ?? null, language: got.language, format: got.format, sha256: got.sha256 ?? null, byte_length: got.byte_length ?? 0, requests: got.tried.length } });
      }

      const ended_at = this.#now();
      this.#ship(run, this.#envelope('AgentRun', run, {
        run_id: run.span_id,
        parent_run_id: run.parent_run_id,
        task: what,
        started_at,
        ended_at,
        status: 'ok',
        inputs: { celex, all, mode: this.simulated ? 'mock' : 'live', watchlist: wl.count, relating: relating.length },
        outputs: { snapshots: snapshots.length, gaps: gaps.length, findings: wl.findings.length },
        produced: [
          ...snapshots.map((s) => ({ contract: 'DocumentSnapshot', id: s.snapshot_id })),
          ...gaps.map((g) => ({ contract: 'DataGap', id: g.gap_id })),
        ],
        /* Read-only retrieval: it changes nothing, so it is green and touches no entity. What each
           retrieval is about is on its own snapshot or gap. */
        autonomy_class: 'autonomous',
        confidence: null,
        risk: 'low',
        handed_off_to: [],
        affected_entities: [],
        evidence: [{
          evidence_id: 'ev-run', kind: 'measurement',
          source_id: null, url: null, locator: 'this run', title: null, publisher: null,
          quote: null, retrieved_at: ended_at, checksum: null,
          supports: 'supports:direct', role: 'primary', simulated: this.simulated,
        }],
        epistemic: {
          fact: [{ field: null, statement: `The run began at ${started_at} and finished at ${ended_at}: ${targets.length} CELEX asked about, ${relating.length} relating act(s) of A1 candidates retrieved on demand (M-2), ${snapshots.length} snapshot(s), ${gaps.length} gap(s).`, evidence_refs: ['ev-run'] }],
          inference: [], interpretation: [],
          unresolved: [
            ...(gaps.length ? [{
              field: null,
              question: 'Is what Cellar serves for the watchlist fully recorded?',
              missing: `It is not: ${gaps.length} request(s) did not end in a complete HTTP 200, and this run says nothing about what they would have returned.`,
              absence_kind: 'null_not_researched',
              blocks: false,
            }] : []),
            ...(wl.findings.length ? [{
              field: null,
              question: 'Do the watchlist\'s sources and instruments agree on every CELEX?',
              missing: `${wl.findings.length} finding(s) of the derivation, reported and not resolved: ${[...new Set(wl.findings.map((f) => f.kind))].join(', ')}. A person decides each.`,
              absence_kind: 'null_not_researched',
              blocks: false,
            }] : []),
          ],
        },
      }));

      run.end({ status: 'ok', outputs: { snapshots: snapshots.length, gaps: gaps.length } });
      return { run_id: run.span_id, trace_id: run.trace_id, watchlist: wl, targets: [...targets.map((t) => t.celex), ...relating.map((t) => t.celex)], relating: relating.map((t) => t.celex), snapshots, gaps };
    } catch (err) {
      run.error(err, { fatal: true });
      run.end({ status: 'failed' });
      throw err;
    }
  }
}
