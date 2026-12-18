#!/usr/bin/env node
/*
 * check-email-dns.mjs — are ivritsuite.com's sending records in place for the sign-in email?
 *
 * Supabase Auth sends the sign-in code through Resend (SMTP smtp.resend.com:465, user `resend`, sender
 * no-reply@ivritsuite.com; the password is a Resend API key that lives only in the Supabase dashboard).
 * Yahoo, AOL and Verizon refuse mail that is not signed with DKIM ("550 5.7.9 … requires this sender to
 * authenticate with DKIM. SPF alone is not sufficient."), so these records are what decide whether a teacher
 * on those providers ever gets a code. This script only reads public DNS; it changes nothing.
 *
 * The records, as Resend's docs name them (resend.com/docs/dashboard/domains/cloudflare and
 * resend.com/docs/add-a-domain — the values themselves are generated per domain, shown in Resend's
 * dashboard under the domain's Records tab):
 *   resend._domainkey   TXT  p=…                                   DKIM (Resend signs with this key)
 *   send                MX   10 feedback-smtp.<region>.amazonses.com   return path (bounces), as the docs print it, or
 *                            10 feedback.forge.rmta.net               Resend's own servers, what ivritsuite.com was given
 *   send                TXT  v=spf1 include:amazonses.com ~all     SPF for that return path (or include:_spf.forge.rmta.net)
 * Resend's dashboard is the authority: the docs show the Amazon SES values, while a domain added later was given
 * Resend's own (the `send` name then also answers as a CNAME to send.forge.rmta.net). Both are accepted.
 * plus, outside Resend:
 *   @ (root)            TXT  v=spf1 include:_spf.mx.cloudflare.net ~all   Cloudflare Email Routing (inbound mail);
 *                                                                          left as it is — the return path has its own SPF
 *   _dmarc              TXT  v=DMARC1; p=none;                     DMARC, monitoring only for now
 *
 * Run:  node scripts/check-email-dns.mjs [--domain ivritsuite.com] [--server 1.1.1.1]
 * Exit code 0 when every check passes, 1 when one fails, 2 when this machine's resolver cannot answer TXT/MX
 * questions at all (some sandboxes and school networks): then nothing was learned about the domain — rerun on
 * another network or with --server. Built-in modules only (no dependencies).
 */
import { promises as dnsp } from 'node:dns';

const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : null; };
const DOMAIN = arg('--domain') || 'ivritsuite.com';
const dns = new dnsp.Resolver();
if (arg('--server')) dns.setServers([arg('--server')]);
const SEND = 'send.' + DOMAIN;                 // Resend's default return-path subdomain
const DKIM = 'resend._domainkey.' + DOMAIN;    // Resend's DKIM selector
const DMARC = '_dmarc.' + DOMAIN;

const results = [];
function report(name, ok, detail) {
  results.push(ok);
  console.log((ok ? 'PASS ' : 'FAIL ') + name);
  console.log('     ' + detail);
}
// TXT answers arrive as arrays of chunks (a long DKIM key is split at 255 characters): join each record.
async function txt(name) {
  try { return { records: (await dns.resolveTxt(name)).map(chunks => chunks.join('')) }; }
  catch (e) { return { records: [], error: e.code || e.message }; }
}
async function mx(name) {
  try { return { records: await dns.resolveMx(name) }; }
  catch (e) { return { records: [], error: e.code || e.message }; }
}
// A resolver that answers no MX for gmail.com answers no TXT or MX for anyone: say so instead of failing the domain.
{
  const probe = await mx('gmail.com');
  if (!probe.records.length) {
    console.log('This machine\'s DNS resolver returned no MX record for gmail.com (' + (probe.error || 'empty') + '), so it cannot');
    console.log('answer these questions and nothing was checked. Run it on another network, or with --server 1.1.1.1.');
    process.exit(2);
  }
}
const show = (r) => r.records.length ? r.records.map(v => JSON.stringify(v)).join(' | ') : '(none: ' + (r.error || 'no records') + ')';
const spfOf = (r) => r.records.filter(v => /^v=spf1(\s|$)/i.test(v));

// 1. Root SPF: still exactly one, still Cloudflare Email Routing's (inbound mail must keep working).
{
  const r = await txt(DOMAIN);
  const spf = spfOf(r);
  const ok = spf.length === 1 && /include:_spf\.mx\.cloudflare\.net/i.test(spf[0]) && /[~-]all\s*$/i.test(spf[0]);
  report(`root SPF on ${DOMAIN}: one record, still including Cloudflare Email Routing`, ok,
    'found ' + (spf.length ? spf.map(v => JSON.stringify(v)).join(' | ') : '(no v=spf1 record' + (r.error ? ': ' + r.error : '') + ')') +
    (spf.length > 1 ? ' — more than one SPF record is a permanent error for every receiver' : ''));
}

// 2. DKIM: Resend's public key.
{
  const r = await txt(DKIM);
  const key = r.records.find(v => /(^|;)\s*p=[A-Za-z0-9+/=]{20,}/.test(v));
  report(`DKIM TXT at ${DKIM} carries a public key (p=…)`, !!key,
    'found ' + (key ? JSON.stringify(key.length > 80 ? key.slice(0, 60) + '…(' + key.length + ' chars)' : key) : show(r)));
}

// 3. Return path: MX on send.<domain> pointing at Amazon SES's feedback host (the region varies).
{
  const r = await mx(SEND);
  const hit = r.records.find(m => /^feedback-smtp\.[a-z0-9-]+\.amazonses\.com\.?$/i.test(m.exchange) || /^feedback\.[a-z0-9.-]*rmta\.net\.?$/i.test(m.exchange));
  report(`return-path MX at ${SEND} → Resend's feedback host (feedback.forge.rmta.net or feedback-smtp.<region>.amazonses.com)`, !!hit,
    'found ' + (r.records.length ? r.records.map(m => m.priority + ' ' + m.exchange).join(' | ') : show(r)));
}

// 4. Return path SPF: TXT on send.<domain> including amazonses.com.
{
  const r = await txt(SEND);
  const spf = spfOf(r);
  const ok = spf.length === 1 && /include:(amazonses\.com|_spf\.[a-z0-9.-]*rmta\.net)/i.test(spf[0]);
  report(`return-path SPF TXT at ${SEND} includes Resend's senders (_spf.forge.rmta.net or amazonses.com)`, ok,
    'found ' + (spf.length ? spf.map(v => JSON.stringify(v)).join(' | ') : show(r)));
}

// 5. DMARC.
{
  const r = await txt(DMARC);
  const d = r.records.filter(v => /^v=DMARC1(\s*;|\s*$)/.test(v));
  report(`DMARC TXT at ${DMARC} starts with v=DMARC1`, d.length === 1,
    'found ' + (d.length ? d.map(v => JSON.stringify(v)).join(' | ') : show(r)) + (d.length > 1 ? ' — more than one DMARC record and receivers ignore them all' : ''));
}

const failed = results.filter(ok => !ok).length;
console.log(`\n${results.length - failed} / ${results.length} checks passed for ${DOMAIN}`);
if (failed) console.log('A record just added at Cloudflare can take a few minutes to show (DNS only, never proxied). Then compare with Resend → Domains → ' + DOMAIN + ' → Records.');
process.exit(failed ? 1 : 0);
