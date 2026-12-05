/* ============================================================
   agent/scout/transport.mjs — the retrieval boundary

   The one place in the Scout that touches the network, so that
   everything above it can be tested without one, and so that a
   refusal has exactly one place to be recorded honestly.

   Zero dependencies: node:https with an agent that opens a CONNECT
   tunnel through the session's egress proxy when HTTPS_PROXY is
   set. TLS verification is never disabled — the proxy re-terminates
   TLS and the CA bundle is already in NODE_EXTRA_CA_CERTS; a
   transport that turned verification off to make a fetch succeed
   would be lying about what it retrieved.

   EVERY RESULT IS A RECORD OF WHAT HAPPENED, including the failures.
   `ok:false` carries a `reason` and, where the refusal came from the
   egress policy rather than the origin, `blocked_by:'egress_policy'`.
   The Scout turns that into a DataGap. It never turns it into
   nothing, and it never turns it into a candidate.

   MockTransport implements the same interface over fixture
   documents. It is the first thing the Scout was built against, and
   every document it serves is on an unresolvable host.

   PER-REQUEST OPTIONS (Track M automation S1, 5 Dec 2026). The
   Cellar connector (agent/cellar/) asks things of the Publications
   Office that the Scout never needed, so `get(url, options)` takes
   them — and with no options it behaves exactly as before, which is
   what the Scout and its suite still rely on:

     accept, accept_language  the two headers Cellar negotiates on;
                              without the second it answers 400
                              (docs/RULE-MAINTENANCE.md §1)
     allowed_hosts            a list; a request or a redirect to a
                              host outside it is refused, not followed
     upgrade_http             an http:// redirect target is fetched
                              over https:// EXPLICITLY, and the chain
                              says so. Without it the old behaviour
                              stands: this transport only speaks TLS,
                              so an http:// target is reached on 443
                              without the record saying so (G2)
     refuse_truncated         a body cut at max_bytes is ok:false.
                              Without it a truncated body is still
                              ok:true with truncated:true — G3 is
                              closed for the callers that ask, and the
                              default is the author's to change
     read_300                 a 300 returns its body (choices_body)
                              so the caller can read the list; it is
                              still ok:false, because a list of
                              documents is not a document
     attempts                 up to this many tries, with backoff, on
                              a timeout, a 429 or a 5xx only. Default
                              1: a 4xx is an answer, never retried

   Every result now also carries `redirects` (the chain followed,
   each step with its status and Location) and `attempts`.

   A `request` hook in the constructor replaces the network with a
   scripted responder, so the redirect, retry and refusal logic above
   is tested as it runs live. A transport built with one is
   simulated, and says so.
   ============================================================ */

import https from 'node:https';
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import { createHash } from 'node:crypto';

export const DEFAULT_LIMITS = {
  timeout_ms: 20000,
  max_bytes: 2 * 1024 * 1024,
  max_redirects: 3,
  /** Politeness. One request at a time per host, with a pause. */
  delay_ms: 1000,
  /** The first retry waits this long, each later one twice as long. Used only when a caller asks for attempts > 1. */
  backoff_ms: 2000,
  user_agent: 'EuDigitalPolicyScout/0.1 (research; read-only; contact via repository)',
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/* ---------------------------------------------------------- tunnel */

/** Opens a CONNECT tunnel and resolves the raw socket. Rejects with
 *  the proxy's own status when it refuses, because "403 on CONNECT"
 *  is the answer, not an unexplained failure. */
function openTunnel(proxyUrl, host, port, timeout_ms) {
  return new Promise((resolve, reject) => {
    const p = new URL(proxyUrl);
    const req = http.request({
      host: p.hostname,
      port: p.port || 80,
      method: 'CONNECT',
      path: `${host}:${port}`,
      headers: { Host: `${host}:${port}` },
      timeout: timeout_ms,
    });
    req.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        const err = new Error(`proxy answered ${res.statusCode} to CONNECT ${host}:${port}`);
        err.proxyStatus = res.statusCode;
        reject(err);
        return;
      }
      resolve(socket);
    });
    req.on('timeout', () => { const err = new Error(`CONNECT to ${host}:${port} timed out`); err.timeout = true; req.destroy(err); });
    req.on('error', reject);
    req.end();
  });
}

class TunnelAgent extends https.Agent {
  constructor(proxyUrl, timeout_ms) { super({ keepAlive: false }); this.proxyUrl = proxyUrl; this.timeout_ms = timeout_ms; }
  createConnection(options, cb) {
    const port = Number(options.port) || 443;
    openTunnel(this.proxyUrl, options.host, port, this.timeout_ms)
      .then((socket) => cb(null, tls.connect({ socket, servername: options.host, ALPNProtocols: ['http/1.1'] })))
      .catch(cb);
  }
}

/* ---------------------------------------------------------- real */

const DEFAULT_ACCEPT = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
const REDIRECTS = [301, 302, 303, 307, 308];
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return null; } };
const retryable = (status) => status === 429 || (status >= 500 && status <= 599);

export class HttpTransport {
  /**
   * @param {object} [limits]   overrides of DEFAULT_LIMITS
   * @param {{request?:Function}} [hooks]
   *   request(url, headers) → Promise<{status, headers, body:Buffer, truncated, final_url}>
   *   replaces the network. A transport with one is simulated.
   */
  constructor(limits = {}, { request = null } = {}) {
    this.limits = { ...DEFAULT_LIMITS, ...limits };
    this.proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
    this.request = request;
    this.simulated = request !== null;
    this.lastRequestAt = 0;
  }

  /** One request at a time, with the configured pause between them.
   *  A scout that hammers a regulator's website is a scout that gets
   *  the repository blocked. */
  async #bePolite() {
    const wait = this.limits.delay_ms - (Date.now() - this.lastRequestAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.lastRequestAt = Date.now();
  }

  async get(url, options = {}) {
    const {
      redirects = 0, chain = [],
      accept = DEFAULT_ACCEPT, accept_language = null, allowed_hosts = null,
      upgrade_http = false, refuse_truncated = false, read_300 = false, attempts = 1,
    } = options;
    const base = { url, redirects: chain };
    if (allowed_hosts && !allowed_hosts.includes(hostOf(url))) {
      return { ok: false, ...base, status: null, reason: `${hostOf(url) ?? 'the address'} is not on the allowed hosts (${allowed_hosts.join(', ')}); not requested`, blocked_by: 'allowlist', elapsed_ms: 0, attempts: 0 };
    }
    await this.#bePolite();
    const started = Date.now();
    try {
      const res = await this.#attempt(url, { accept, accept_language }, attempts);
      const elapsed_ms = Date.now() - started;
      const tried = res.attempts;

      if (REDIRECTS.includes(res.status) && res.headers.location) {
        if (redirects >= this.limits.max_redirects) {
          return { ok: false, ...base, status: res.status, reason: 'too many redirects', blocked_by: null, elapsed_ms, attempts: tried };
        }
        const next = new URL(res.headers.location, url);
        const upgraded = upgrade_http && next.protocol === 'http:';
        if (upgraded) next.protocol = 'https:';
        const step = { status: res.status, location: String(res.headers.location), upgraded_to_https: upgraded };
        const nextChain = [...chain, step];
        if (allowed_hosts && !allowed_hosts.includes(next.hostname)) {
          return { ok: false, url, redirects: nextChain, status: res.status, reason: `redirect to ${next.hostname}, which is not on the allowed hosts; not followed`, blocked_by: 'allowlist', elapsed_ms, attempts: tried };
        }
        return this.get(next.toString(), { ...options, redirects: redirects + 1, chain: nextChain });
      }
      if (res.status === 300 && read_300) {
        return {
          ok: false, ...base, final_url: res.final_url, status: 300, reason: 'origin answered 300: a list of documents, not a document',
          multiple_choices: true, choices_body: res.body, content_type: res.headers['content-type'] ?? null,
          truncated: res.truncated, blocked_by: null, elapsed_ms, attempts: tried,
        };
      }
      if (res.status !== 200) {
        return { ok: false, ...base, final_url: res.final_url, status: res.status, reason: `origin answered ${res.status}`, blocked_by: null, elapsed_ms, attempts: tried };
      }
      if (res.truncated && refuse_truncated) {
        return {
          ok: false, ...base, final_url: res.final_url, status: 200, truncated: true,
          reason: `the body exceeded ${this.limits.max_bytes} bytes and was cut; a partial document is not the document`,
          blocked_by: null, elapsed_ms, attempts: tried,
        };
      }
      return {
        ok: true,
        ...base,
        final_url: res.final_url,
        status: 200,
        bytes: res.body,
        byte_length: res.body.length,
        sha256: sha256(res.body),
        content_type: res.headers['content-type'] ?? null,
        truncated: res.truncated,
        elapsed_ms,
        blocked_by: null,
        attempts: tried,
      };
    } catch (err) {
      const elapsed_ms = Date.now() - started;
      const blocked_by = err.proxyStatus === 403 || err.proxyStatus === 407 ? 'egress_policy' : null;
      return { ok: false, ...base, status: err.proxyStatus ?? null, reason: err.message, blocked_by, elapsed_ms, attempts: err.attempts ?? 1 };
    }
  }

  /** One request, retried only on what may be transient: a timeout, a 429, a 5xx. A refusal by the
   *  proxy and every other 4xx are answers, returned at once. */
  async #attempt(url, headers, attempts) {
    for (let i = 1; ; i++) {
      if (i > 1) {
        await new Promise((r) => setTimeout(r, this.limits.backoff_ms * 2 ** (i - 2)));
        await this.#bePolite();
      }
      try {
        const res = this.request ? await this.request(url, this.#headers(headers)) : await this.#once(url, headers);
        if (i < attempts && retryable(res.status)) continue;
        return { ...res, attempts: i };
      } catch (err) {
        if (err.timeout && i < attempts) continue;
        err.attempts = i;
        throw err;
      }
    }
  }

  #headers({ accept = DEFAULT_ACCEPT, accept_language = null } = {}) {
    const h = { 'User-Agent': this.limits.user_agent, Accept: accept };
    if (accept_language) h['Accept-Language'] = accept_language;
    return h;
  }

  #once(url, headers = {}) {
    const u = new URL(url);
    const opts = {
      method: 'GET',
      host: u.hostname,
      port: u.port || 443,
      path: `${u.pathname}${u.search}`,
      headers: this.#headers(headers),
      timeout: this.limits.timeout_ms,
    };
    if (this.proxy) opts.agent = new TunnelAgent(this.proxy, this.limits.timeout_ms);

    return new Promise((resolve, reject) => {
      const req = https.request(opts, (res) => {
        const chunks = [];
        let total = 0;
        let truncated = false;
        res.on('data', (c) => {
          total += c.length;
          if (total <= this.limits.max_bytes) chunks.push(c);
          else if (!truncated) { truncated = true; res.destroy(); }
        });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks), truncated, final_url: url }));
        res.on('close', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks), truncated, final_url: url }));
        res.on('error', reject);
      });
      req.on('timeout', () => {
        const err = new Error(`request to ${u.hostname} timed out after ${this.limits.timeout_ms}ms`);
        err.timeout = true;
        req.destroy(err);
      });
      req.on('error', reject);
      req.end();
    });
  }
}

/* ---------------------------------------------------------- mock */

/**
 * Serves fixture documents. Same interface, no network, and every
 * result carries `simulated: true` so nothing downstream can mistake
 * a fixture for a retrieval.
 */
export class MockTransport {
  constructor(documents) {
    this.documents = new Map(Object.entries(documents));
    this.simulated = true;
    this.requests = [];
  }

  async get(url) {
    this.requests.push(url);
    const doc = this.documents.get(url);
    if (!doc) {
      return { ok: false, url, status: 404, reason: 'no fixture document at this address', blocked_by: null, elapsed_ms: 1, simulated: true };
    }
    if (doc.blocked) {
      return { ok: false, url, status: 403, reason: doc.reason ?? 'simulated refusal', blocked_by: doc.blocked_by ?? 'egress_policy', elapsed_ms: 1, simulated: true };
    }
    const bytes = Buffer.from(doc.body, 'utf8');
    return {
      ok: true,
      url,
      final_url: url,
      status: 200,
      bytes,
      byte_length: bytes.length,
      sha256: sha256(bytes),
      content_type: doc.content_type ?? 'text/html; charset=utf-8',
      truncated: false,
      elapsed_ms: 1,
      blocked_by: null,
      simulated: true,
    };
  }
}
