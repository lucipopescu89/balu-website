/* AtelierBalu – trimite cererile din formularele site-ului pe e-mailul atelierului.
   Rulează pe Vercel, la adresa /api/cerere. Parola căsuței NU se scrie aici:
   stă în Vercel, la Settings > Environment Variables, cu numele SMTP_PASS. */
import nodemailer from 'nodemailer';

const CASUTA = process.env.SMTP_USER || 'contact@atelierbalu.com';
const SERVER = process.env.SMTP_HOST || 'mail.atelierbalu.com';
const PORT = Number(process.env.SMTP_PORT || 465);

const TIPURI = { oferta: 'Cerere de ofertă', rezervare: 'Rezervare din Shop' };
const FISIERE_PERMISE = /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf)$/;
const MAX_FISIERE = 5;

/* cel mult 10 cereri în 10 minute de la aceeași adresă de internet */
const FEREASTRA = 10 * 60 * 1000;
const MAX_CERERI = 10;
const vizite = new Map();

function preaMulte(ip) {
  const acum = Date.now();
  if (vizite.size > 1000) vizite.clear();
  const recente = (vizite.get(ip) || []).filter((t) => acum - t < FEREASTRA);
  recente.push(acum);
  vizite.set(ip, recente);
  return recente.length > MAX_CERERI;
}

/* text pe un singur rând, cu lungime limitată */
function scurt(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]+/g, ' ').trim().slice(0, max);
}

/* text care poate avea mai multe rânduri */
function lung(v, max) {
  const t = String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]+/g, ' ').trim();
  return t.length > max ? t.slice(0, max) + ' […]' : t;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  /* doar formularele de pe site, nu și alte site-uri */
  const origine = req.headers.origin;
  if (origine) {
    let gazda = '';
    try { gazda = new URL(origine).host; } catch (e) { /* adresă greșită */ }
    if (gazda !== req.headers.host) return res.status(403).json({ ok: false });
  }

  let d;
  try { d = req.body; } catch (e) { d = null; }
  if (!d || typeof d !== 'object') return res.status(400).json({ ok: false });

  /* câmp ascuns: îl completează doar roboții */
  if (d.site_web) return res.status(400).json({ ok: false });

  const nume = scurt(d.nume, 120);
  const telefon = scurt(d.telefon, 60);
  const piesa = scurt(d.piesa, 120);
  const email = scurt(d.email, 200);
  const randuri = Array.isArray(d.randuri) ? d.randuri.slice(0, 20).map((r) => lung(r, 4000)).filter(Boolean) : [];
  if (!Object.hasOwn(TIPURI, d.tip) || !nume || !telefon || !randuri.length || d.acord !== true) {
    return res.status(400).json({ ok: false });
  }

  const ip = scurt(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '', 60).split(',')[0];
  if (preaMulte(ip)) return res.status(429).json({ ok: false });

  const parola = process.env.SMTP_PASS;
  if (!parola) {
    console.error('cerere: lipsește SMTP_PASS din Vercel (Settings > Environment Variables)');
    return res.status(503).json({ ok: false });
  }

  const atasamente = (Array.isArray(d.fisiere) ? d.fisiere : [])
    .slice(0, MAX_FISIERE)
    .filter((f) => f && FISIERE_PERMISE.test(f.tip) && typeof f.continut === 'string' && f.continut)
    .map((f, i) => ({
      filename: scurt(f.nume, 100).replace(/[\\/:*?"<>|]+/g, '-') || 'fisier-' + (i + 1),
      contentType: f.tip,
      content: f.continut,
      encoding: 'base64'
    }));
  const lipsa = (Array.isArray(d.neatasate) ? d.neatasate : []).slice(0, 10).map((n) => scurt(n, 100)).filter(Boolean);

  const text = randuri.slice();
  if (atasamente.length) text.push('', 'Fișiere atașate: ' + atasamente.length);
  if (lipsa.length) text.push('', 'Fișiere alese de client, dar neatașate (de cerut pe WhatsApp): ' + lipsa.join(', '));
  text.push('', '--', 'Trimis din formularul de pe atelierbalu.com');

  const posta = nodemailer.createTransport({
    host: SERVER,
    port: PORT,
    secure: PORT === 465,
    requireTLS: PORT !== 465,
    auth: { user: CASUTA, pass: parola },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000
  });

  try {
    await posta.sendMail({
      from: { name: 'Site AtelierBalu', address: CASUTA },
      to: CASUTA,
      replyTo: /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ? { name: nume, address: email } : undefined,
      subject: TIPURI[d.tip] + (piesa ? ': ' + piesa : '') + ' – ' + nume,
      text: text.join('\n'),
      attachments: atasamente
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    /* în jurnal ajunge doar motivul tehnic, fără datele clientului */
    console.error('cerere: e-mailul nu a plecat', e && e.code, e && e.responseCode);
    return res.status(502).json({ ok: false });
  } finally {
    posta.close();
  }
}
