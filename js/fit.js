/* Lecture des fichiers .fit (Garmin, Wahoo, Zwift, Strava…) et détection des efforts maximaux.
   Pur calcul, sans DOM. window.Fit dans le navigateur, module sous Node. */
(function (root) {
  'use strict';

  const FIT_EPOCH = 631065600; // 1989-12-31T00:00:00Z en secondes Unix
  const BASE = { // base type -> [taille, lecteur, valeur invalide]
    0x00: [1, 'u8', 0xFF], 0x01: [1, 'i8', 0x7F], 0x02: [1, 'u8', 0xFF], 0x83: [2, 'i16', 0x7FFF], 0x84: [2, 'u16', 0xFFFF],
    0x85: [4, 'i32', 0x7FFFFFFF], 0x86: [4, 'u32', 0xFFFFFFFF], 0x07: [1, 'str', null], 0x88: [4, 'f32', null], 0x89: [8, 'f64', null],
    0x0A: [1, 'u8', 0x00], 0x8B: [2, 'u16', 0x0000], 0x8C: [4, 'u32', 0x00000000], 0x0D: [1, 'u8', 0xFF],
    0x8E: [8, 'i64', null], 0x8F: [8, 'u64', null], 0x90: [8, 'u64', null]
  };

  function readVal(dv, off, type, size, le) {
    const b = BASE[type] || [1, 'u8', 0xFF];
    const unit = b[0];
    if (size !== unit || b[1] === 'str') return null; // tableaux et chaînes ignorés
    let v;
    switch (b[1]) {
      case 'u8': v = dv.getUint8(off); break;
      case 'i8': v = dv.getInt8(off); break;
      case 'u16': v = dv.getUint16(off, le); break;
      case 'i16': v = dv.getInt16(off, le); break;
      case 'u32': v = dv.getUint32(off, le); break;
      case 'i32': v = dv.getInt32(off, le); break;
      case 'f32': v = dv.getFloat32(off, le); break;
      case 'f64': v = dv.getFloat64(off, le); break;
      default: return null;
    }
    if (b[2] !== null && v === b[2]) return null;
    return v;
  }

  // Retourne { records: [{t, p, hr, cad, alt}], sport, start, device }
  function parseFit(buffer) {
    const dv = new DataView(buffer);
    if (buffer.byteLength < 14) throw new Error('Fichier trop court');
    const headerSize = dv.getUint8(0);
    const dataSize = dv.getUint32(4, true);
    const sig = String.fromCharCode(dv.getUint8(8), dv.getUint8(9), dv.getUint8(10), dv.getUint8(11));
    if (sig !== '.FIT') throw new Error("Ce n'est pas un fichier .fit");
    let off = headerSize;
    const end = Math.min(headerSize + dataSize, buffer.byteLength);
    const defs = {};
    const records = [];
    let lastTs = null, sport = null, startTime = null;

    while (off < end) {
      const hdr = dv.getUint8(off); off += 1;
      let local, compressed = false, tsOffset = 0;
      if (hdr & 0x80) { compressed = true; local = (hdr >> 5) & 0x03; tsOffset = hdr & 0x1F; }
      else local = hdr & 0x0F;

      if (!compressed && (hdr & 0x40)) {
        // message de définition
        const arch = dv.getUint8(off + 1);
        const le = arch === 0;
        const global = le ? dv.getUint16(off + 2, true) : dv.getUint16(off + 2, false);
        const nFields = dv.getUint8(off + 4);
        off += 5;
        const fields = [];
        let size = 0;
        for (let i = 0; i < nFields; i++) {
          const f = { num: dv.getUint8(off), size: dv.getUint8(off + 1), type: dv.getUint8(off + 2), dev: false };
          fields.push(f); size += f.size; off += 3;
        }
        if (hdr & 0x20) {
          const nDev = dv.getUint8(off); off += 1;
          for (let i = 0; i < nDev; i++) {
            const f = { num: dv.getUint8(off), size: dv.getUint8(off + 1), type: 0x0D, dev: true };
            fields.push(f); size += f.size; off += 3;
          }
        }
        defs[local] = { global, le, fields, size };
        continue;
      }

      const def = defs[local];
      if (!def) throw new Error('Définition de message manquante : fichier corrompu');
      const le = def.le;
      if (def.global === 20) {
        const r = {};
        let p = off;
        for (const f of def.fields) {
          if (!f.dev) {
            const v = readVal(dv, p, f.type, f.size, le);
            if (v !== null) {
              switch (f.num) {
                case 253: r.ts = v; break;
                case 7: r.p = v; break;
                case 3: r.hr = v; break;
                case 4: r.cad = v; break;
                case 2: r.alt = v / 5 - 500; break;
                case 78: r.alt = v / 5 - 500; break;
                case 6: r.spd = v / 1000; break;
                case 73: r.spd = v / 1000; break;
                case 5: r.dist = v / 100; break;
              }
            }
          }
          p += f.size;
        }
        if (compressed && lastTs !== null) {
          const base = lastTs & ~0x1F;
          let ts = base + tsOffset;
          if (ts < lastTs) ts += 0x20;
          r.ts = ts;
        }
        if (r.ts != null) { lastTs = r.ts; records.push(r); }
      } else if (def.global === 18 || def.global === 34) {
        // session / activity : sport et heure de départ
        let p = off;
        for (const f of def.fields) {
          if (!f.dev) {
            const v = readVal(dv, p, f.type, f.size, le);
            if (v !== null) {
              if (def.global === 18 && f.num === 5) sport = v;
              if (def.global === 18 && f.num === 2 && startTime == null) startTime = v;
            }
          }
          p += f.size;
        }
      } else if (def.global === 253 || def.global === 0) {
        // en-tête compressé possible : suivre le timestamp
        let p = off;
        for (const f of def.fields) {
          if (!f.dev && f.num === 253) { const v = readVal(dv, p, f.type, f.size, le); if (v !== null) lastTs = v; }
          p += f.size;
        }
      }
      off += def.size;
    }
    if (!records.length) throw new Error('Aucun enregistrement de puissance dans ce fichier');
    return {
      records: records.map(r => ({ t: r.ts + FIT_EPOCH, p: r.p, hr: r.hr, cad: r.cad, alt: r.alt, spd: r.spd })),
      sport, start: (startTime != null ? startTime : records[0].ts) + FIT_EPOCH
    };
  }

  // Rééchantillonnage à 1 Hz. Trous ≤ 5 s : valeur précédente ; trous plus longs : zéro (pause).
  function toStream(records) {
    const recs = records.filter(r => r.t != null).sort((a, b) => a.t - b.t);
    if (!recs.length) return null;
    const t0 = recs[0].t, t1 = recs[recs.length - 1].t;
    const n = Math.min(t1 - t0 + 1, 48 * 3600);
    const p = new Float32Array(n), hr = new Float32Array(n), cad = new Float32Array(n), has = new Uint8Array(n);
    let hasPower = false, hasHr = false;
    for (const r of recs) {
      const i = r.t - t0; if (i < 0 || i >= n) continue;
      has[i] = 1;
      if (r.p != null) { p[i] = r.p; hasPower = true; }
      if (r.hr != null) { hr[i] = r.hr; hasHr = true; }
      if (r.cad != null) cad[i] = r.cad;
    }
    // comblement des trous courts
    let last = -1;
    for (let i = 0; i < n; i++) {
      if (has[i]) { last = i; continue; }
      if (last >= 0 && i - last <= 5) { p[i] = p[last]; hr[i] = hr[last]; cad[i] = cad[last]; }
    }
    return { t0, n, p, hr, cad, hasPower, hasHr };
  }

  function prefix(arr, n) { const s = new Float64Array(n + 1); for (let i = 0; i < n; i++) s[i + 1] = s[i] + arr[i]; return s; }

  // Meilleure fenêtre de durée d (s) évitant les fenêtres [a,b) de `taken` élargies d'une marge
  function bestWindow(sp, n, d, taken, margin) {
    let best = -1, bi = -1;
    outer: for (let i = 0; i + d <= n; i++) {
      for (const w of taken) { if (i < w.end + margin && i + d > w.start - margin) { i = w.end + margin - 1; continue outer; } }
      const s = sp[i + d] - sp[i];
      if (s > best) { best = s; bi = i; }
    }
    if (bi < 0) return null;
    return { start: bi, end: bi + d, mean: best / d };
  }

  function stats(stream, w) {
    const { p, hr, cad } = stream;
    let peak = 0, pk = w.start, hs = 0, hn = 0, cs = 0, cn = 0, hmax = 0;
    for (let i = w.start; i < w.end; i++) {
      if (p[i] > peak) { peak = p[i]; pk = i; }
      if (hr[i] > 0) { hs += hr[i]; hn++; if (hr[i] > hmax) hmax = hr[i]; }
      if (cad[i] > 0) { cs += cad[i]; cn++; }
    }
    // durée alactique : du départ de la fenêtre jusqu'à la chute de 3,5 % sous le pic
    let talac = null;
    if (w.end - w.start <= 60) {
      let j = pk; while (j < w.end && p[j] >= peak * 0.965) j++;
      talac = j - w.start;
    }
    return { peak, peakAt: pk - w.start, hr: hn ? hs / hn : null, hrmax: hmax || null, cad: cn ? cs / cn : null, talac };
  }

  // Détection : [{key:'p12',d:720},{key:'p6',d:360},{key:'p3',d:180},{key:'s1',d:20},{key:'s2',d:20}]
  // 1) meilleure fenêtre indépendante pour chaque durée longue ; 2) validation du plus long au plus court
  // (un vrai 12 min vaut au moins 78 % du meilleur 6 min, sinon le fichier n'en contient pas) ;
  // 3) les fenêtres courtes sont recalculées hors des efforts longs validés ; 4) deux sprints séparés d'au moins 3 min.
  function detectEfforts(stream, durations) {
    const sp = prefix(stream.p, stream.n);
    const out = {};
    const long = durations.filter(x => x.d > 60).sort((a, b) => b.d - a.d);
    const indep = {};
    for (const x of long) indep[x.key] = bestWindow(sp, stream.n, x.d, [], 0);
    const validWins = [];
    for (let i = 0; i < long.length; i++) {
      const x = long[i];
      let w = bestWindow(sp, stream.n, x.d, validWins, 60);
      if (!w || w.mean <= 0) continue;
      const shorter = long[i + 1] ? indep[long[i + 1].key] : null;
      const longerValid = validWins.length ? validWins[validWins.length - 1] : null;
      let valid = true, why = null;
      if (shorter && w.mean < 0.78 * shorter.mean) { valid = false; why = "Pas d'effort maximal de cette durée dans le fichier"; }
      if (valid && longerValid && w.mean < longerValid.mean) { valid = false; why = "Moins puissant que l'effort plus long : pas un effort maximal"; }
      if (valid) validWins.push(w);
      out[x.key] = Object.assign({ d: x.d, key: x.key, valid, why }, w, stats(stream, w));
    }
    const sprints = durations.filter(x => x.d <= 60);
    const taken = validWins.slice();
    const refLong = validWins.length ? Math.max(...validWins.map(w => w.mean)) : 0;
    let first = null;
    for (const x of sprints) {
      const w = bestWindow(sp, stream.n, x.d, taken, first ? 180 : 60);
      if (!w || w.mean <= 0) continue;
      let valid = true, why = null;
      if (refLong && w.mean < 1.3 * refLong) { valid = false; why = 'Trop faible pour un sprint maximal'; }
      if (first && w.mean < 0.85 * first.mean) { valid = false; why = 'Bien plus faible que le premier sprint : probablement pas un sprint'; }
      taken.push(w);
      if (!first) first = w;
      out[x.key] = Object.assign({ d: x.d, key: x.key, valid, why }, w, stats(stream, w));
    }
    return out;
  }

  // Moyenne sur une fenêtre quelconque (réglage manuel)
  function windowAt(stream, start, d) {
    start = Math.max(0, Math.min(stream.n - d, Math.round(start)));
    let s = 0; for (let i = start; i < start + d; i++) s += stream.p[i];
    const w = { start, end: start + d, mean: s / d, d };
    return Object.assign(w, stats(stream, w));
  }

  // Série réduite pour tracer le fichier (max ~600 points)
  function downsample(stream, maxPts) {
    const step = Math.max(1, Math.ceil(stream.n / (maxPts || 600)));
    const xs = [], ys = [];
    for (let i = 0; i < stream.n; i += step) {
      let s = 0, c = 0; for (let j = i; j < Math.min(i + step, stream.n); j++) { s += stream.p[j]; c++; }
      xs.push(i); ys.push(c ? s / c : 0);
    }
    return { xs, ys, step };
  }

  const Fit = { parseFit, toStream, detectEfforts, windowAt, downsample, FIT_EPOCH };
  if (typeof module !== 'undefined' && module.exports) module.exports = Fit;
  root.Fit = Fit;
})(typeof window !== 'undefined' ? window : globalThis);
