/* Bot papan skor Block Blast.
 *
 * Alur: pemain menekan tombol "Kirim skor" di halaman game -> GitHub membuka
 * Issue baru dengan isi yang sudah terisi otomatis -> workflow ini memparsing
 * issue tersebut, memvalidasi, lalu memperbarui scores.json di branch main dan
 * gh-pages lewat GitHub API. Halaman publik sendiri TIDAK pernah menulis ke
 * repo dan tidak menyimpan token apa pun.
 *
 * Dijalankan oleh .github/workflows/scores.yml di Node.js 20.
 * Variabel: GH_TOKEN, REPO, ISSUE_NUMBER, ISSUE_TITLE, ISSUE_BODY, ISSUE_USER.
 * DRY_RUN=1 -> hanya mencetak hasilnya, tidak menyentuh repo (dipakai untuk uji).
 */
const DRY = process.env.DRY_RUN === '1';
const { GH_TOKEN, REPO, ISSUE_NUMBER, ISSUE_TITLE, ISSUE_BODY, ISSUE_USER } = process.env;
const BRANCHES = ['main', 'gh-pages'];
const FILE = 'scores.json';
const MAX_ENTRIES = 200;

const title = String(ISSUE_TITLE || '');
const body = String(ISSUE_BODY || '');
const issueNo = Number(ISSUE_NUMBER || 0);

/* ---------- pembersihan & validasi (fungsi murni, biar bisa diuji) ---------- */
export function cleanName(raw) {
  let s = String(raw == null ? '' : raw)
    .replace(/[`*_>#]/g, ' ')
    .replace(/@(?=[a-zA-Z])/g, '')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length > 16) s = s.slice(0, 16).trim();
  return s;
}

export function field(text, key) {
  const m = String(text).match(new RegExp('^\\s*' + key + '\\s*[:=]\\s*(.{1,80})$', 'im'));
  return m ? m[1].trim() : '';
}

export function parseScore(text) {
  const line = field(text, 'skor').replace(/<[^>]*>/g, ' ').trim();
  /* harus diawali angka; sisa baris yang aneh-aneh tidak ikut terbaca */
  const m = line.match(/^(\d{1,9})(?!\d)/);
  if (!m) return NaN;
  return parseInt(m[1], 10);
}

/* Judul cadangan kalau badan issue diubah orang: "SKOR: 1234 (Nama)". */
export function parseTitle(t) {
  const m = String(t).match(/SKOR\s*[:=]\s*([0-9]{1,9})\s*[(\-–]?\s*([^)\-–]*)/i);
  if (!m) return { score: NaN, name: '' };
  return { score: parseInt(m[1], 10), name: cleanName(m[2]) };
}

export function buildEntry() {
  const fromTitle = parseTitle(title);
  let name = cleanName(field(body, 'nama')) || fromTitle.name || 'Pemain';
  let score = parseScore(body);
  if (!isFinite(score)) score = fromTitle.score;
  const combo = parseInt(field(body, 'kombo').replace(/[^0-9]/g, ''), 10);
  const lines = parseInt(field(body, 'baris').replace(/[^0-9]/g, ''), 10);
  const dateRaw = field(body, 'tanggal').slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : new Date().toISOString().slice(0, 10);
  return {
    ok: isFinite(score) && score >= 0 && score <= 20000000 && name.length >= 2,
    entry: {
      name,
      score: isFinite(score) ? score : 0,
      date,
      ...(isFinite(combo) && combo > 0 ? { combo } : {}),
      ...(isFinite(lines) && lines > 0 ? { lines } : {})
    }
  };
}

export function merge(prev, entry) {
  const list = Array.isArray(prev && prev.top) ? prev.top.slice() : [];
  const key = (e) => `${String(e.name).toLowerCase()}|${e.score}|${String(e.date).slice(0, 10)}`;
  let dup = false;
  for (const e of list) {
    if (e && key(e) === key(entry)) { dup = true; break; }
  }
  if (!dup) list.push(entry);
  list.sort((a, b) => (b.score | 0) - (a.score | 0) || String(a.name).localeCompare(String(b.name)));
  return {
    schema: 1,
    type: 'block-blast-leaderboard',
    note: 'Diperbarui otomatis oleh .github/workflows/scores.yml dari Issue berisi skor. Halaman game hanya membaca berkas ini.',
    updated: new Date().toISOString(),
    total: list.length,
    top: list.slice(0, MAX_ENTRIES),
    dup
  };
}

/* ---------- jalur API (hanya saat jalan sungguhan) ---------- */
async function api(path, init = {}) {
  const res = await fetch('https://api.github.com' + path, {
    ...init,
    headers: {
      Authorization: 'Bearer ' + GH_TOKEN,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'block-blast-scores-bot',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers || {})
    }
  });
  const txt = await res.text();
  let json = null;
  try { json = txt ? JSON.parse(txt) : null; } catch { json = { raw: txt }; }
  if (!res.ok) {
    const err = new Error(`API ${res.status} ${path}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}
async function readScores(branch) {
  try {
    const d = await api(`/repos/${REPO}/contents/${FILE}?ref=${encodeURIComponent(branch)}`);
    const text = Buffer.from(String(d.content || '').replace(/\s/g, ''), 'base64').toString('utf8');
    return { sha: d.sha, data: JSON.parse(text) };
  } catch (e) {
    if (e.status === 404) return { sha: null, data: { top: [] } };
    throw e;
  }
}
async function writeScores(branch, sha, next) {
  const content = JSON.stringify(next, null, 2) + '\n';
  return api(`/repos/${REPO}/contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: `chore(skor): papan peringkat dari issue #${issueNo}`,
      content: Buffer.from(content, 'utf8').toString('base64'),
      branch,
      ...(sha ? { sha } : {})
    })
  });
}
async function comment(text) {
  return api(`/repos/${REPO}/issues/${issueNo}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body: text })
  });
}
async function closeIssue() {
  return api(`/repos/${REPO}/issues/${issueNo}`, {
    method: 'PATCH',
    body: JSON.stringify({ state: 'closed', state_reason: 'completed' })
  });
}
async function label(name) {
  try {
    await api(`/repos/${REPO}/issues/${issueNo}/labels`, {
      method: 'POST',
      body: JSON.stringify({ labels: [name] })
    });
  } catch (e) {
    if (e.status === 404 || e.status === 422) {
      try {
        await api(`/repos/${REPO}/labels`, {
          method: 'POST',
          body: JSON.stringify({ name, color: 'a855f7', description: 'Skor pemain Block Blast' })
        });
        await api(`/repos/${REPO}/issues/${issueNo}/labels`, {
          method: 'POST',
          body: JSON.stringify({ labels: [name] })
        });
      } catch { /* label cuma hiasan, jangan sampai menggagalkan alur */ }
    }
  }
}

/* ---------- utama ---------- */
async function main() {
  const parsed = buildEntry();
  if (!parsed.ok) {
    const msg = 'Skor belum bisa dibaca. Jawab issue ini (atau buat issue baru) dengan format:\n\n' +
      '```\nnama: NamaKamu\nskor: 1234\nkombo: 3\nbaris: 5\ntanggal: 2026-12-16\n```\n\n' +
      'Nama 2-16 karakter, skor berupa angka. Halaman game sudah mengisi ini otomatis kalau tombol "Kirim skor" dipakai.';
    if (DRY) { console.log('TOLAK:', JSON.stringify(parsed.entry)); return; }
    await comment(msg);
    await label('tidak-valid');
    return;
  }
  let data;
  if (DRY) data = { top: [] };
  else {
    const cur = await readScores('main');
    data = cur.data;
  }
  const next = merge({ top: Array.isArray(data.top) ? data.top : [] }, parsed.entry);
  if (DRY) {
    console.log('ENTRI:', JSON.stringify(parsed.entry));
    console.log('HASIL:', JSON.stringify(next, null, 2));
    return;
  }
  if (next.dup) {
    await comment(`Skor **${parsed.entry.score}** atas nama **${parsed.entry.name}** sudah ada di papan (tanggal ${parsed.entry.date}). Tidak ditambahkan dua kali. Terima kasih!`);
    await label('skor');
    await closeIssue();
    return;
  }

  const results = [];
  for (const branch of BRANCHES) {
    const cur = await readScores(branch);
    const nb = merge({ top: Array.isArray(cur.data.top) ? cur.data.top : [] }, parsed.entry);
    await writeScores(branch, cur.sha, nb);
    results.push(branch);
  }
  const rank = next.top.findIndex((e) => e.name === parsed.entry.name && e.score === parsed.entry.score) + 1;
  await comment(
    `Skormu masuk papan peringkat, **${parsed.entry.name}**!\n\n` +
    `- Skor: **${parsed.entry.score}**\n` +
    `- Peringkat: **#${rank || '-'}** dari ${next.top.length} skor\n` +
    `- Tanggal: ${parsed.entry.date}\n` +
    `- Tersimpan di \`scores.json\` branch: ${results.join(', ')}\n\n` +
    `Lihat papan lengkapnya di https://zallxdpe.github.io/block-blast/ (hard refresh kalau masih versi lama).`
  );
  await label('skor');
  await closeIssue();
  console.log('Selesai. Entri:', JSON.stringify(parsed.entry), 'cabang:', results.join(','));
}

const isMain = process.argv[1] && (process.argv[1].endsWith('update-scores.mjs') || process.argv[1].endsWith('update-scores.js'));
if (isMain) {
  main().catch(async (e) => {
    console.error('GAGAL:', e && e.message ? e.message : e);
    if (e && e.body) console.error(JSON.stringify(e.body).slice(0, 600));
    if (!DRY && GH_TOKEN && REPO && issueNo) {
      try {
        await comment('Waduh, bot papan skor gagal memproses issue ini. Teknis: `' + String(e.message || e).slice(0, 200) + '`');
      } catch { /* diabaikan */ }
    }
    process.exit(1);
  });
}
