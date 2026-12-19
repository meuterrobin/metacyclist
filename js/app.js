/* MetaCyclist : profil, protocole, test, résultats, MetaLab. La partie visiteur (accueil, connexion, exemple) est dans public.js,
   l'interface coach dans coach.js. */
(function () {
  'use strict';
  const M = window.Model, Fit = window.Fit, X = window.EXPLAIN;
  const $ = id => document.getElementById(id);
  const app = $('app');
  const DUR = [{ key: 'p12', d: 720 }, { key: 'p6', d: 360 }, { key: 'p3', d: 180 }, { key: 's1', d: 20 }, { key: 's2', d: 20 }];
  const LABELS = { s1: 'Sprint 1 · 20 s', s2: 'Sprint 2 · 20 s', p3: '3 minutes', p6: '6 minutes', p12: '12 minutes' };
  const FAT = { none: 'Pas de mesure', dexa: 'DEXA', 'bia-pro': 'Impédancemétrie professionnelle', 'skinfold-pro': 'Plis cutanés (professionnel)', 'skinfold-self': 'Plis cutanés (soi-même)', 'bia-home': 'Balance impédancemètre' };
  const ZC = ['#64748b', '#38bdf8', '#c4e45a', '#fbbf24', '#ff7a2f', '#ff4d7d', '#c084fc'];

  const S = { sb: null, session: null, me: null, subject: null, tests: [], races: [], files: [], src: {}, charts: {}, views: {}, lab: null, recovery: false, demo: false, linkError: null, welcome: false, prefill: null };
  const CFG = window.MC_CONFIG, DEMO_ROUTES = ['resultats', 'lab', 'protocole'];

  // ---------- utilitaires ----------
  const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '–' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => { if (!iso) return '–'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const hhmm = (t0, s) => { const d = new Date((t0 + s) * 1000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const daysTo = iso => Math.round((new Date(iso + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let tt; function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3200); }
  async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg || 'Copié'); } catch (e) { toast('Copie impossible : sélectionne le texte à la main'); } }
  const fullName = p => `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.email;
  const isCoach = () => S.me && S.me.role === 'coach';
  const AGR = { bon: 'bonne', moyen: 'moyenne', faible: 'faible' };
  const redirectUrl = () => location.origin + location.pathname;
  function err(e) { console.error(e); toast(translate(e && e.message ? e.message : String(e))); }
  function translate(m) {
    const map = [['Invalid login credentials', 'E-mail ou mot de passe incorrect'], ['Email not confirmed', 'Ton adresse e-mail n\'est pas encore confirmée'], ['User already registered', 'Un compte existe déjà avec cet e-mail'], ['Password should be at least', 'Mot de passe trop court (8 caractères minimum)'], ['security purposes', 'Patiente une minute avant de redemander un e-mail'], ['email rate limit', 'Trop d\'e-mails envoyés pour l\'instant : réessaie dans une heure'], ['rate limit', 'Trop de demandes : réessaie dans quelques minutes'], ['Aucun crédit', 'Débloque ton test avant de calculer ton profil'], ['row-level security', 'Action non autorisée pour ce compte'], ['Failed to fetch', 'Connexion au serveur impossible : vérifie ta connexion']];
    for (const [k, v] of map) if (m.toLowerCase().includes(k.toLowerCase())) return v; return m;
  }
  const IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', road: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.5-5 7-5s7 1.5 7 5M17 5a3.5 3.5 0 0 1 0 7M19 15c2 .6 3 2 3 5"/>', plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 2h13"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

  // ---------- données ----------
  function analyzeTest(t) {
    const e = t.efforts || {}; const sprints = [], efforts = [];
    for (const k of ['s1', 's2']) if (e[k] && e[k].p > 0) sprints.push({ pMean: e[k].p, t: 20, peak: e[k].peak || null, talac: e[k].talac == null ? null : e[k].talac });
    for (const [k, d] of [['p3', 180], ['p6', 360], ['p12', 720]]) if (e[k] && e[k].p > 0) efforts.push({ t: d, p: e[k].p });
    return M.analyze({ bw: +t.weight_kg, fatPct: t.fat_pct == null ? null : +t.fat_pct, sprints, efforts });
  }
  const summary = r => ({ vlamax: +r.vlamax.toFixed(3), vlaSrc: r.vlamaxSource, vo2max: +r.vo2max.toFixed(1), pma: Math.round(r.pma), sl1: Math.round(r.lt1), sl2: Math.round(r.pmlss), cp: Math.round(r.cp.cp), wprime: Math.round(r.cp.wprime), fatmax: r.fatmax ? r.fatmax.P : null, agreement: r.agreement });
  async function loadSubjectData() {
    const id = S.subject.id;
    const [t, r] = await Promise.all([
      S.sb.from('tests').select('*').eq('athlete_id', id).order('test_date'),
      S.sb.from('races').select('*').eq('athlete_id', id).order('race_date')
    ]);
    if (t.error) throw t.error; if (r.error) throw r.error;
    S.tests = t.data; S.races = r.data; S.lab = null;
  }
  const lastTest = () => S.tests.length ? S.tests[S.tests.length - 1] : null;
  function lastResult() { const t = lastTest(); if (!t) return null; const r = analyzeTest(t); return r.error ? null : r; }
  const disc = () => M.DISCIPLINES.find(d => d.id === (S.subject && S.subject.discipline)) || M.DISCIPLINES[2];
  const nextRace = () => S.races.find(r => r.race_date >= today()) || null;

  // ---------- accès : coaché (inclus) ou public (un crédit par test) ----------
  const unlocked = m => !!(m && m.unlocked_until && new Date(m.unlocked_until) > new Date());
  const canTest = () => !!S.me && !S.demo && (isCoach() || S.me.plan === 'coached' || S.me.credits > 0 || unlocked(S.me));
  async function refreshMe() {
    const { data } = await S.sb.from('profiles').select('*').eq('id', S.me.id).maybeSingle();
    if (data) { const same = S.subject && S.subject.id === data.id; S.me = data; if (same) S.subject = data; }
    return data;
  }
  function payUrl() { try { const u = new URL(CFG.payLink); u.searchParams.set('client_reference_id', S.me.id); u.searchParams.set('locked_prefilled_email', S.me.email); return u.toString(); } catch (e) { return CFG.payLink; } }
  function accessCard() {
    if (!S.me || S.demo || isCoach() || S.me.plan === 'coached') return '';
    const m = S.me;
    if (m.credits > 0 || unlocked(m)) return `<div class="note ok">Ton test est débloqué${unlocked(m) ? ` jusqu'au ${fmtDate(m.unlocked_until)} : tu peux déposer et corriger tes fichiers d'ici là` : ' : dépose tes fichiers quand tu veux'}.</div>`;
    const pay = CFG.payLink;
    return `<div class="card paywall"><header><h3>Débloque ton test</h3>${pay ? `<span class="price">${fmt(CFG.price)} €</span>` : '<span class="pill warn">bientôt</span>'}</header>
      <p class="small">${pay ? 'Un paiement unique débloque un test complet : rapport, zones, MetaLab, explications et PDF. Tu as ensuite 14 jours pour déposer et corriger tes fichiers.' : "L'accès pour les cyclistes qui ne sont pas coachés par Robin ouvre bientôt. En attendant, tu peux lire le protocole et préparer ton test."}</p>
      ${pay ? `<div class="row"><a class="btn primary" href="${esc(payUrl())}" target="_blank" rel="noopener">Payer ${fmt(CFG.price)} € et débloquer</a><button class="btn" id="payChk">J'ai payé, vérifier</button></div><p class="tiny">Le paiement s'ouvre dans un nouvel onglet, chez Stripe. Reviens ensuite ici.</p>` : ''}
      <form class="row" id="fInv" style="align-items:flex-end"><div class="field" style="flex:1;min-width:190px"><label for="invCode">Coaché par Robin ? Entre ton code d'invitation</label><input id="invCode" autocomplete="off" spellcheck="false"></div><button class="btn">Valider</button></form></div>`;
  }
  function bindAccess() {
    const chk = $('payChk');
    if (chk) chk.addEventListener('click', async () => { chk.disabled = true; await refreshMe(); chk.disabled = false; if (canTest()) { toast('Paiement reçu : ton test est débloqué'); route(); } else toast("Paiement pas encore enregistré. L'activation peut prendre un peu de temps."); });
    const fi = $('fInv');
    if (fi) fi.addEventListener('submit', async ev => { ev.preventDefault(); const code = $('invCode').value.trim(); if (!code) return; const { data, error } = await S.sb.rpc('redeem_invite', { p_code: code }); if (error) return err(error); if (data !== true) return toast('Code inconnu : vérifie-le avec ton coach'); await refreshMe(); toast('Accès coaché activé'); route(); });
  }
  function loadScript(src) { return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error('Chargement impossible, vérifie ta connexion')); document.head.appendChild(el); }); }

  // ---------- coquille ----------
  function navItems() {
    if (S.demo) return [['resultats', 'Exemple', 'chart'], ['lab', 'MetaLab', 'lab'], ['protocole', 'Protocole', 'road']];
    if (isCoach()) {
      const a = [['athletes', 'Athlètes', 'team']];
      if (S.subject && S.subject.id !== S.me.id) a.push(['resultats', 'Résultats', 'chart'], ['lab', 'MetaLab', 'lab'], ['plan', 'Plan', 'plan'], ['seances', 'Séances', 'bolt'], ['profil', 'Fiche', 'user']);
      a.push(['bibliotheque', 'Bibliothèque', 'book']); return a;
    }
    return [['accueil', 'Accueil', 'home'], ['protocole', 'Protocole', 'road'], ['test', 'Test', 'up'], ['resultats', 'Résultats', 'chart'], ['lab', 'MetaLab', 'lab'], ['profil', 'Profil', 'user']];
  }
  function shell() {
    const foot = S.demo ? `<span class="pill warn">Exemple · données fictives</span><a class="btn primary" href="#inscription">Créer mon compte</a><a class="btn sm ghost" href="#decouvrir">Quitter l'exemple</a>`
      : `<span class="small muted">${esc(fullName(S.me))}</span><span class="pill ${isCoach() ? 'gly' : 'aero'}">${isCoach() ? 'Coach' : S.me.plan === 'coached' ? 'Athlète coaché' : 'Athlète'}</span><button class="btn sm ghost" id="out">Se déconnecter</button><button class="link tiny" data-legal="confidentialite">Confidentialité</button>`;
    app.innerHTML = `<div class="shell"><aside class="side"><div class="logo"><i></i><span>Meta<b>Cyclist</b></span></div><nav class="nav" id="nav"></nav>
      <div class="foot">${foot}</div></aside>
      <main><div class="topbar"><div class="logo"><i></i><span>Meta<b>Cyclist</b></span></div>${S.demo ? '<a class="btn sm primary" href="#inscription">Créer mon compte</a>' : '<button class="btn sm ghost" id="out2">Déconnexion</button>'}</div><div id="ctx"></div><div class="page" id="view"></div></main></div>`;
    if (S.demo) return;
    const out = () => S.sb.auth.signOut();
    $('out').addEventListener('click', out); $('out2').addEventListener('click', out);
  }
  function drawNav(cur) {
    const items = navItems();
    $('nav').innerHTML = items.map(([id, label, ic]) => `<a href="#${id}" class="${id === cur ? 'active' : ''}">${icon(ic)}<span>${label}</span></a>`).join('');
    const c = $('ctx');
    c.innerHTML = S.demo ? `<div class="banner" style="max-width:1080px;margin:0 auto 16px"><span><strong>Exemple.</strong> Athlète fictif, mêmes calculs que pour un vrai test. Tout est cliquable.</span><a class="btn sm primary" href="#inscription">Faire mon test</a></div>` : isCoach() && S.subject && S.subject.id !== S.me.id ? `<div class="banner" style="max-width:1080px;margin:0 auto 16px"><span>Athlète : <strong>${esc(fullName(S.subject))}</strong> <span class="tiny">${esc(S.subject.email)}</span></span><a class="btn sm" href="#athletes">Changer d'athlète</a></div>` : '';
  }
  let routeNo = 0;
  async function route() {
    if (!S.me || !$('view')) return;
    let v = (location.hash || '').slice(1);
    const ids = navItems().map(x => x[0]);
    if (!ids.includes(v)) v = ids[0];
    const no = ++routeNo;
    drawNav(v); destroyCharts();
    const view = $('view'); view.innerHTML = '';
    const pane = document.createElement('div'); pane.className = 'pane'; view.appendChild(pane);
    try { await S.views[v](pane); }
    catch (e) { if (no !== routeNo) return; pane.innerHTML = `<div class="note bad">Erreur : ${esc(e.message || e)}</div>`; console.error(e); }
    if (no === routeNo) window.scrollTo(0, 0);
  }
  // Un seul aiguillage : athlète ou coach connecté, exemple, ou visiteur.
  function dispatch() {
    const v = (location.hash || '').slice(1);
    if (v.includes('=')) return;                       // retour d'un lien e-mail : la bibliothèque s'en occupe
    if (S.session && !S.demo) { if (S.me) route(); return; }
    if (S.demo && DEMO_ROUTES.includes(v)) return route();
    if (v === 'exemple') return window.MC.startDemo();
    window.MC.stopDemo(); window.MC.publicRoute(v);
  }
  window.addEventListener('hashchange', dispatch);

  let entering = null;
  function enter() { if (!entering) entering = enter0().finally(() => { entering = null; }); return entering; }
  async function enter0() {
    window.MC.stopDemo();
    const uid = S.session.user.id, ls = window.MC.ls;
    let { data, error } = await S.sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (error) { err(error); return; }
    if (!data) { app.innerHTML = '<div class="empty" style="padding-top:30vh"><p>Profil introuvable. Contacte ton coach.</p><button class="btn" id="o3">Se déconnecter</button></div>'; $('o3').addEventListener('click', () => S.sb.auth.signOut()); return; }
    S.me = data; ls.set('mc-known', '1'); ls.del('mc-pending');
    // lien d'invitation ouvert par quelqu'un qui a déjà un compte : il passe coaché
    const inv = ls.get('mc-invite');
    if (inv) { ls.del('mc-invite'); if (!isCoach() && S.me.plan !== 'coached') { const r = await S.sb.rpc('redeem_invite', { p_code: inv }); if (r.data === true) { await refreshMe(); toast('Accès coaché activé'); } else setTimeout(() => toast("Ton lien d'invitation n'est plus valable : demande le nouveau à ton coach"), 600); } }
    if (!isCoach() && (!S.me.consent_at || !S.me.health_consent_at || S.me.consent_version !== window.LEGAL.version)) { window.MC.renderConsent(); return; }
    if (!isCoach()) { S.subject = S.me; await loadSubjectData(); } else S.subject = null;
    shell();
    const h = (location.hash || '').slice(1);
    if (['connexion', 'inscription', 'confirmation', 'oubli', 'decouvrir', 'exemple'].includes(h)) history.replaceState(null, '', location.pathname);
    if (!isCoach() && (!S.me.weight_kg || !S.me.first_name) && !location.hash) history.replaceState(null, '', '#profil');
    if (S.welcome) { S.welcome = false; toast('Adresse confirmée. Bienvenue !'); }
    route();
  }

  // ---------- graphiques ----------
  function destroyCharts() { Object.values(S.charts).forEach(c => c.destroy()); S.charts = {}; }
  function opts(xT, yT) {
    const ink = css('--ink-2'), line = css('--line');
    return { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { labels: { color: ink, boxWidth: 10, boxHeight: 10, usePointStyle: true } } },
      scales: { x: { title: { display: !!xT, text: xT, color: ink }, ticks: { color: ink, maxTicksLimit: 8 }, grid: { color: line } }, y: { title: { display: !!yT, text: yT, color: ink }, ticks: { color: ink }, grid: { color: line } } } };
  }
  function chart(id, cfg) { if (typeof Chart === 'undefined' || !$(id)) return; if (S.charts[id]) S.charts[id].destroy(); S.charts[id] = new Chart($(id), cfg); }

  // ---------- feuille d'explication ----------
  function explain(key, r) {
    const x = X[key]; if (!x) return;
    let val = '', read = '';
    const d = disc();
    if (r) {
      const bw = r.bw;
      if (key === 'vlamax') { val = r.vlamaxEstimated ? fmt(r.vlamax, 2) : '–'; if (r.vlamaxEstimated) read = r.vlamax > d.hi ? `Tu es au-dessus de la fourchette de ta discipline (${fmt(d.lo, 2)} à ${fmt(d.hi, 2)}). La baisser de 0,1 vaudrait environ ${fmt(r.sensVla)} W de plus à SL2.` : r.vlamax < d.lo ? `Tu es sous la fourchette de ta discipline (${fmt(d.lo, 2)} à ${fmt(d.hi, 2)}) : profil très économe, mais qui peut manquer de punch.` : `Tu es dans la fourchette de ta discipline (${fmt(d.lo, 2)} à ${fmt(d.hi, 2)}).`; }
      if (key === 'vo2max') { val = fmt(r.vo2max); read = `Chaque point gagné vaut environ ${fmt(r.sensVo2)} W de plus à SL2 pour toi.`; }
      if (key === 'pma') { val = fmt(r.pma); read = `Soit ${fmt(r.pma / bw, 2)} W/kg.`; }
      if (key === 'sl2') { val = fmt(r.pmlss); read = `Soit ${fmt(r.pmlss / bw, 2)} W/kg, à ${fmt(r.pctMlss * 100)} % de ta VO2max. Ta puissance critique mesurée est de ${fmt(r.cp.cp)} W${r.agreement ? ' : concordance ' + AGR[r.agreement] : ''}.`; }
      if (key === 'sl1') { val = fmt(r.lt1); read = `Ton SL1 est à ${fmt(r.lt1 / r.pmlss * 100)} % de ton SL2. Tes sorties d'endurance se font en dessous de ${fmt(r.lt1)} W.`; }
      if (key === 'cp') { val = `${fmt(r.cp.cp)} · ${fmt(r.cp.wprime / 1000, 1)}`; read = `Ta réserve W' représente ${fmt(r.cp.wprime / bw / 1000, 2)} kJ/kg.`; }
      if (key === 'fatmax' && r.fatmax) { val = fmt(r.fatmax.P); read = `À cette puissance tu brûles environ ${fmt(r.fatmax.fatGh)} g de graisses par heure, à ${fmt(r.fatmax.pctVo2max * 100)} % de ta VO2max.`; }
      if (key === 'cho') { val = fmt(r.choMLSS); read = `À SL1, tu en brûles environ ${fmt(r.choLT1)} g/h.`; }
    }
    const R = window.REFS, SE = window.SESSIONS, ids = [];
    const cite = list => (list && list.length) ? `<sup class="cite">${list.map(id => { if (!ids.includes(id)) ids.push(id); return ids.indexOf(id) + 1; }).join(', ')}</sup>` : '';
    const sci = (x.science || []).map(q => `<li>${esc(q.t)}${cite(q.r)}</li>`).join('');
    const zs = new Set();
    const ses = Object.entries(x.sessions || {}).map(([g, list]) => `<div class="sgroup"><h5>${esc(g)}</h5>${list.map(id => { const q = SE[id]; (q.d.match(/Z[1-7]/g) || []).forEach(z => zs.add(+z[1])); return `<div class="stype"><div><strong>${esc(q.n)}</strong> <span class="pill ${q.tag === 'étude' ? 'aero' : ''}">${q.tag === 'étude' ? 'testé dans une étude' : 'pratique de terrain'}</span>${q.ref ? cite([q.ref]) : ''}</div><div class="small muted">${esc(q.d)}</div></div>`; }).join('')}</div>`).join('');
    const myZ = r && r.zones && zs.size ? `<p class="tiny">Tes zones : ${[...zs].sort().map(n => { const z = r.zones[n - 1]; return `Z${n} ${z.hi == null ? '> ' + fmt(z.lo) : fmt(z.lo) + ' à ' + fmt(z.hi)} W`; }).join(' · ')}</p>` : (ses ? '<p class="tiny">Les zones (Z1 à Z7) renvoient à ton tableau de zones, calculé sur tes seuils.</p>' : '');
    const refs = ids.map(id => { const f = R[id], txt = `${esc(f.a)} (${f.y}). ${esc(f.t)}. <em>${esc(f.j)}</em>.`; return `<li>${f.u ? `<a href="${f.u}" target="_blank" rel="noopener">${txt}</a>` : txt}</li>`; }).join('');
    const EV = { solide: ['ok', 'Bien établi'], 'modéré': ['aero', 'Établi en partie'], 'limité': ['warn', "Peu d'études"] }[x.evidence];
    $('sheetBody').innerHTML = `<div class="row between"><div><h4>${esc(x.unit)}</h4><h2>${esc(x.title)}</h2></div><button class="btn sm ghost" id="shClose">Fermer</button></div>
      ${val ? `<div class="big num" style="color:var(--${x.color === 'ink' ? 'ink' : x.color})">${val}</div>` : ''}
      ${read ? `<div class="note ok">${esc(read)}</div>` : ''}
      <div><h4>C'est quoi</h4><p>${esc(x.what)}</p></div>
      <div><h4>Pourquoi ça compte</h4><p>${esc(x.why)}</p></div>
      ${x.how ? `<div><h4>Comment c'est calculé ici</h4><p>${esc(x.how)}</p></div>` : ''}
      <div><h4>Ce qui le fait bouger</h4><ul class="notes">${x.move.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>
      ${sci ? `<div><h4>Ce que disent les études ${EV ? `<span class="pill ${EV[0]}">${EV[1]}</span>` : ''}</h4><ul class="notes sci">${sci}</ul></div>` : ''}
      ${ses ? `<div><h4>Types de séances</h4>${ses}${myZ}</div>` : ''}
      <div><h4>Ce que ça change ailleurs</h4><p>${esc(x.impact)}</p></div>
      <div class="note warn"><strong>À savoir.</strong> ${esc(x.trap)}</div>
      ${refs ? `<details class="refs"><summary>Références (${ids.length})</summary><ol>${refs}</ol></details>` : ''}
      ${S.subject && S.tests.length ? '<a class="btn" href="#lab" id="shLab">Tester dans le MetaLab</a>' : ''}`;
    const sh = $('sheet'); if (!sh.open) sh.showModal(); sh.scrollTop = 0;
    $('shClose').addEventListener('click', () => sh.close());
    const l = $('shLab'); if (l) l.addEventListener('click', () => sh.close());
  }
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });

  function tiles(r, prev) {
    const bw = r.bw;
    const dl = (a, b, d) => (prev && a != null && b != null) ? `<span class="${a - b >= 0 ? 'up' : 'down'}">${a - b >= 0 ? '+' : ''}${fmt(a - b, d)}</span> ` : '';
    const T = (key, c, label, value, unit, hint) => `<button class="tile c-${c}" data-x="${key}"><span class="label">${label}<span class="q">?</span></span><span class="value">${value}<small>${unit}</small></span><span class="hint">${hint}</span></button>`;
    return `<div class="tiles">
      ${T('vlamax', 'gly', 'VLamax', r.vlamaxEstimated ? fmt(r.vlamax, 2) : '–', 'mmol/L/s', r.vlamaxEstimated ? dl(r.vlamax, prev && prev.vlamax, 2).replace(/class="(up|down)"/, 'class="muted"') + (r.vlamaxSource === 'sprint' ? 'puissance glycolytique' : r.vlamaxSource === 'plafond' ? 'ajustée : sprint faible' : 'déduite des efforts longs') : '')}
      ${T('vo2max', 'aero', 'VO2max', fmt(r.vo2max), 'ml/kg/min', dl(r.vo2max, prev && prev.vo2max, 1) + 'estimée')}
      ${T('pma', 'aero', 'PMA', fmt(r.pma), 'W', dl(r.pma, prev && prev.pma, 0) + fmt(r.pma / bw, 2) + ' W/kg')}
      ${T('sl2', 'la', 'SL2 · seuil', fmt(r.pmlss), 'W', dl(r.pmlss, prev && prev.pmlss, 0) + fmt(r.pmlss / bw, 2) + ' W/kg')}
      ${T('sl1', 'la', 'SL1', fmt(r.lt1), 'W', dl(r.lt1, prev && prev.lt1, 0) + fmt(r.lt1 / bw, 2) + ' W/kg')}
      ${T('fatmax', 'fat', 'FatMax', r.fatmax ? fmt(r.fatmax.P) : '–', 'W', r.fatmax ? fmt(r.fatmax.fatGh) + ' g/h de graisses' : '')}
      ${T('cho', 'gly', 'Glucides au seuil', fmt(r.choMLSS), 'g/h', 'à SL1 : ' + fmt(r.choLT1) + ' g/h')}
      ${T('cp', 'ink', "CP · W'", fmt(r.cp.cp), 'W', "W' " + fmt(r.cp.wprime / 1000, 1) + ' kJ')}
    </div>`;
  }
  function bindTiles(root, r) { root.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => explain(b.dataset.x, r))); }

  // ---------- vue : accueil ----------
  S.views.accueil = async v => {
    const t = lastTest(), r = lastResult(), race = nextRace();
    const since = t ? -daysTo(t.test_date) : null;
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Tableau de bord</div><h1>Bonjour ${esc(S.me.first_name || '')}</h1></div>${race ? `<span class="pill gly">${esc(race.name)} dans ${daysTo(race.race_date)} j</span>` : ''}</div>
      ${!r ? `${accessCard()}<div class="card"><h2>Ton premier test, en 4 étapes</h2><ol class="steps">
          <li><div><span class="t">Complète ton profil</span>${S.me.weight_kg && S.me.birth_year ? ' <span class="pill ok">fait</span>' : ' <a class="btn sm" href="#profil">Compléter</a>'}<div class="small muted">Poids, année de naissance, discipline visée.</div></div></li>
          <li><div><span class="t">Lis le protocole</span><span class="dur">5 min</span><div class="small muted">Deux séances d'environ 1 h 20, sur ta côte habituelle, sur le plat ou sur home trainer.</div></div></li>
          <li><div><span class="t">Roule tes deux séances</span><span class="dur">48 h au plus entre les deux</span><div class="small muted">Séance 1 : deux sprints de 20 s et 12 minutes. Séance 2 : 3 minutes et 6 minutes.</div></div></li>
          <li><div><span class="t">Dépose tes deux fichiers .fit</span><div class="small muted">Les efforts sont repérés tout seuls et ton profil s'affiche aussitôt.</div></div></li></ol>
        <div class="row"><a class="btn primary" href="#protocole">Voir le protocole</a><a class="btn" href="#test">Déposer mes fichiers</a></div></div>` :
      `<div class="card"><header><h2>Ton profil au ${fmtDate(t.test_date)}</h2><span class="pill ${since > 56 ? 'warn' : 'ok'}">${since > 56 ? 'Test à refaire' : 'Test à jour'}</span></header>${tiles(r)}<p class="tiny">Touche une valeur pour comprendre ce qu'elle veut dire. ${since > 56 ? 'Ton dernier test a plus de 8 semaines.' : 'Prochain test conseillé vers le ' + fmtDate(window.Engine.addDays(t.test_date, 49)) + '.'}</p>
        <div class="row"><a class="btn" href="#resultats">Rapport complet</a><a class="btn" href="#lab">Ouvrir le MetaLab</a></div></div>`}
      <div class="grid"><div class="card"><header><h3>Prochaines courses</h3><a class="btn sm" href="#profil">Gérer</a></header>${S.races.filter(x => x.race_date >= today()).slice(0, 4).map(x => `<div class="row between"><span><strong>${esc(x.name)}</strong> <span class="pill">${esc(x.priority)}</span></span><span class="num muted">${fmtDate(x.race_date)} · J-${daysTo(x.race_date)}</span></div>`).join('') || '<p class="muted small">Aucune course enregistrée. Ajoute tes objectifs dans ton profil pour garder le compte à rebours sous les yeux.</p>'}</div>
      <div class="card"><h3>Bien refaire le test</h3><ul class="notes"><li>Même route, même sens, mêmes conditions qu'au test précédent.</li><li>Pas de côte près de chez toi ? Fais tous les efforts sur le plat, et garde ce choix à chaque fois.</li><li>48 heures au plus entre les deux séances, avec un jour de repos entre les deux.</li></ul></div></div>`;
    if (r) bindTiles(v, r);
    bindAccess();
  };

  // ---------- vue : protocole ----------
  S.views.protocole = async v => {
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Test de terrain</div><h1>Le protocole</h1></div></div>
      <p class="lead">Deux séances. Le résultat n'a de valeur que si tu refais exactement la même chose à chaque test : ce qui change d'un test à l'autre, ce doit être toi, pas la route ni la météo.</p>
      <div class="note warn"><strong>Ta santé d'abord.</strong> Ce protocole demande des efforts maximaux. Ne le fais que si tu es en bonne santé et habitué à l'effort intense. Au moindre doute (problème cardiaque ou respiratoire, reprise après une longue pause, plus de 40 ans sans suivi récent), demande l'avis d'un médecin avant. Arrête tout de suite en cas de douleur dans la poitrine, de malaise ou de vertige.</div>
      <div class="grid">
        <div class="card"><h3>Les règles</h3><ul class="notes">
          <li><strong>Même route à chaque test</strong>, même sens, même point de départ pour chaque effort.</li>
          <li><strong>Une montée régulière</strong> de 4 à 7 % pour les efforts de 3, 6 et 12 minutes. Pas de côte assez longue ? Fais-les sur le plat, sur une route sans stop ni rond-point, et reste sur le plat à tous les tests suivants.</li>
          <li><strong>48 heures au plus</strong> entre la séance 1 et la séance 2, avec un jour de repos (ou très facile) entre les deux.</li>
          <li><strong>Mêmes conditions</strong> : même heure, vent faible, pas de pluie, température proche.</li>
        </ul></div>
        <div class="card"><h3>Avant de partir</h3><ul class="notes">
          <li>Pas de séance dure ni de course dans les 48 heures qui précèdent la séance 1.</li>
          <li>Pèse-toi le matin, à jeun. C'est ce poids que tu entres dans l'outil.</li>
          <li>Repas habituel 2 à 3 heures avant. Même dose de café que d'habitude.</li>
          <li>Capteur de puissance : fais le zéro après 10 minutes d'échauffement. Enregistrement à 1 seconde, pas de pause automatique.</li>
          <li>Enregistre toute la séance dans un seul fichier.</li>
        </ul></div>
      </div>
      <div class="grid">
        <div class="card"><header><h3>Séance 1 · sprints et 12 minutes</h3><span class="pill aero">environ 1 h 20</span></header><ol class="steps">
          <li><div><span class="t">Échauffement</span><span class="dur">15 min</span><div class="small muted">10 min en montant doucement, 3 min allure soutenue, 2 min facile.</div></div></li>
          <li><div><span class="t">3 accélérations</span><span class="dur">3 × 10 s</span><div class="small muted">10 s vives, 50 s tranquilles. Puis 4 min facile.</div></div></li>
          <li><div><span class="t">Sprint 1</span><span class="dur">20 s à fond</span><div class="small muted">Sur le plat ou un léger faux plat. Départ lancé à 25 km/h, tout donner de la première à la dernière seconde.</div></div></li>
          <li><div><span class="t">Récupération complète</span><span class="dur">9 à 10 min</span><div class="small muted">Très facile. Reviens au même point de départ.</div></div></li>
          <li><div><span class="t">Sprint 2</span><span class="dur">20 s à fond</span><div class="small muted">Même endroit, même braquet, même position.</div></div></li>
          <li><div><span class="t">Transition</span><span class="dur">15 min facile</span></div></li>
          <li><div><span class="t">12 minutes à fond</span><span class="dur">12 min</span><div class="small muted">Régulier. Pars à l'allure que tu penses tenir, donne tout sur les 3 dernières minutes. Pas de sprint final.</div></div></li>
          <li><div><span class="t">Retour au calme</span><span class="dur">10 min</span></div></li></ol></div>
        <div class="card"><header><h3>Séance 2 · 3 minutes et 6 minutes</h3><span class="pill aero">environ 1 h 20</span></header><ol class="steps">
          <li><div><span class="t">Échauffement</span><span class="dur">15 min</span><div class="small muted">Comme à la séance 1, puis 2 × 1 min un peu au-dessus du seuil, et 5 min facile.</div></div></li>
          <li><div><span class="t">3 minutes à fond</span><span class="dur">3 min</span><div class="small muted">Départ franc mais pas en sprint, puis le maximum tenable jusqu'au bout.</div></div></li>
          <li><div><span class="t">Récupération longue</span><span class="dur">35 min facile</span><div class="small muted">Très facile, bois. La réserve anaérobie doit se reconstituer.</div></div></li>
          <li><div><span class="t">6 minutes à fond</span><span class="dur">6 min</span><div class="small muted">Même route, même départ. Régulier, sans sprint final.</div></div></li>
          <li><div><span class="t">Retour au calme</span><span class="dur">10 min</span></div></li></ol></div>
      </div>
      <div class="card"><h3>Et sur home trainer ?</h3><ul class="notes">
        <li>Tu peux faire le test sur home trainer, avec le même protocole. Indique-le au moment de déposer tes fichiers.</li>
        <li>La puissance tenue à l'intérieur est souvent un peu plus basse que dehors (chaleur, position figée). Tes zones seront donc justes pour le home trainer, et un peu basses pour la route.</li>
        <li>L'idéal est un test dans chaque condition, mais deux tests rapprochés, c'est lourd. Choisis celle où tu t'entraînes le plus, et garde-la d'un test à l'autre.</li>
        <li>Si ton test a été fait sur route et que tu fais une séance sur home trainer, vise le bas de la zone plutôt que le haut. Mets un ventilateur et bois davantage.</li>
      </ul></div>
      <div class="card"><h3>Composition corporelle (facultatif)</h3><p class="muted small">Si tu as une mesure de ta masse grasse (DEXA, impédancemétrie professionnelle, plis cutanés), entre-la avec ton test : l'estimation de la VLamax sera plus juste. Garde toujours la même méthode d'un test à l'autre. Sans mesure, l'outil utilise une valeur de référence et le signale.</p><div class="row">${S.demo ? '<a class="btn primary" href="#inscription">Créer mon compte pour faire le test</a>' : '<a class="btn primary" href="#test">J\'ai roulé, je dépose mes fichiers</a>'}</div></div>`;
  };

  let curTest = null;

  // ---------- vue : test ----------
  S.views.test = async v => {
    if (isCoach()) { v.innerHTML = '<div class="note">Le dépôt de test se fait depuis le compte de l\'athlète.</div>'; return; }
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Nouveau test</div><h1>Dépose tes fichiers</h1></div></div>
      ${accessCard()}
      <div class="card"><div class="form">
        <div class="field"><label for="tDate">Date de la séance 1</label><input id="tDate" type="date" value="${today()}"></div>
        <div class="field"><label for="tWeight">Poids du matin</label><input id="tWeight" type="number" inputmode="decimal" min="35" max="160" step="0.1" value="${S.me.weight_kg || ''}"><span class="unit">kg</span></div>
        <div class="field"><label for="tFatM">Composition corporelle</label><select id="tFatM">${Object.entries(FAT).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
        <div class="field"><label for="tFat">Masse grasse</label><input id="tFat" type="number" inputmode="decimal" min="3" max="50" step="0.1" disabled><span class="unit">%</span></div>
        <div class="field"><label for="tLoc">Lieu du test</label><select id="tLoc"><option value="route">Sur route</option><option value="home-trainer">Sur home trainer</option></select></div>
        <div class="field full"><label for="tNotes">Notes (route, météo, sensations)</label><input id="tNotes" autocomplete="off" placeholder="Montée du Bois, 14 °C, vent faible"></div></div></div>
      <div class="card"><label class="drop" id="drop"><input id="fileIn" type="file" accept=".fit,.FIT" multiple><strong>Glisse ici tes deux fichiers .fit</strong><br><span class="small">ou touche pour les choisir. Export « fichier original » depuis Garmin Connect, Wahoo, Strava ou Intervals.icu.</span></label><div id="files" style="display:flex;flex-direction:column;gap:12px"></div></div>
      <div class="card"><header><h3>Efforts retenus</h3><span class="tiny">Remplis depuis tes fichiers. Tu peux corriger.</span></header><div class="tablewrap"><table><thead><tr><th>Effort</th><th class="num">Puissance moyenne</th><th class="num">Pic</th><th class="num">FC</th><th>Source</th></tr></thead><tbody>
        ${['s1', 's2', 'p3', 'p6', 'p12'].map(k => `<tr><td>${LABELS[k]}</td><td class="num"><input id="in_${k}" type="number" inputmode="numeric" min="0"> W</td><td class="num">${k[0] === 's' ? `<input id="in_${k}peak" type="number" inputmode="numeric" min="0"> W` : '–'}</td><td class="num"><input id="in_${k}hr" type="number" inputmode="numeric" min="0" style="width:70px"></td><td class="tiny" id="src_${k}">à la main</td></tr>`).join('')}
      </tbody></table></div><div class="row"><button class="btn primary" id="run">${canTest() ? 'Calculer mon profil' : 'Débloquer pour calculer mon profil'}</button><span class="small muted" id="st"></span></div></div>`;
    S.files = []; S.src = {};
    $('tFatM').addEventListener('change', () => { const n = $('tFatM').value === 'none'; $('tFat').disabled = n; if (n) $('tFat').value = ''; });
    ['s1', 's2', 'p3', 'p6', 'p12'].forEach(k => $('in_' + k).addEventListener('input', () => { S.src[k] = { src: 'à la main', talac: null }; $('src_' + k).textContent = 'à la main'; }));
    const drop = $('drop');
    ['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', ev => addFiles(ev.dataTransfer.files));
    $('fileIn').addEventListener('change', ev => { addFiles(ev.target.files); ev.target.value = ''; });
    $('run').addEventListener('click', saveTest);
    bindAccess();
  };
  async function addFiles(list) {
    for (const f of Array.from(list)) {
      try { const parsed = Fit.parseFit(await f.arrayBuffer()); const stream = Fit.toStream(parsed.records); if (!stream || !stream.hasPower) throw new Error('pas de données de puissance'); S.files.push({ name: f.name, parsed, stream, efforts: Fit.detectEfforts(stream, DUR) }); }
      catch (e) { toast(`${f.name} : ${e.message}`); }
    }
    drawFiles();
  }
  function drawFiles() {
    const box = $('files'); box.innerHTML = '';
    S.files.forEach((F, i) => {
      const d = document.createElement('div'); d.className = 'card'; d.style.background = 'var(--surface-2)';
      d.innerHTML = `<header><strong>${esc(F.name)}</strong><span class="tiny">${new Date(F.parsed.start * 1000).toLocaleDateString('fr-FR')} · ${mmss(F.stream.n)}</span><button class="btn sm" data-rm="${i}">Retirer</button></header><canvas class="trace" id="tr${i}"></canvas>
        <div class="tablewrap"><table><thead><tr><th>Effort</th><th class="num">Heure</th><th class="num">Moyenne</th><th class="num">Pic</th><th class="num">FC</th><th>Lecture</th></tr></thead><tbody>${DUR.map(x => { const e = F.efforts[x.key]; if (!e) return ''; return `<tr class="${e.valid ? '' : 'invalid'}"><td>${LABELS[x.key]}</td><td class="num">${hhmm(F.stream.t0, e.start)}</td><td class="num">${fmt(e.mean)} W</td><td class="num">${fmt(e.peak)} W</td><td class="num">${fmt(e.hr)}</td><td>${e.valid ? '<span class="pill ok">retenu</span>' : `<span class="pill">${esc(e.why || 'écarté')}</span>`}</td></tr>`; }).join('')}</tbody></table></div>`;
      box.appendChild(d); trace($('tr' + i), F);
    });
    box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { S.files.splice(+b.dataset.rm, 1); drawFiles(); }));
    let n = 0;
    for (const x of DUR) {
      let best = null, bf = null; for (const F of S.files) { const e = F.efforts[x.key]; if (e && e.valid && (!best || e.mean > best.mean)) { best = e; bf = F; } }
      if (best) { n++; $('in_' + x.key).value = Math.round(best.mean); if ($('in_' + x.key + 'peak')) $('in_' + x.key + 'peak').value = Math.round(best.peak); if (best.hr) $('in_' + x.key + 'hr').value = Math.round(best.hr); const src = `${bf.name} à ${hhmm(bf.stream.t0, best.start)}`; S.src[x.key] = { src, talac: best.talac }; $('src_' + x.key).textContent = src; }
    }
    if (S.files.length) { $('st').textContent = `${n} effort(s) trouvés sur 5.`; const d0 = new Date(Math.min(...S.files.map(f => f.parsed.start)) * 1000); $('tDate').value = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`; }
  }
  function trace(c, F) {
    const w = c.clientWidth || 600, h = 110, dpr = window.devicePixelRatio || 1; c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    const ds = Fit.downsample(F.stream, w), max = Math.max(50, ...ds.ys) * 1.05;
    const col = { s1: css('--gly'), s2: css('--gly'), p3: css('--la'), p6: css('--aero'), p12: css('--aero') };
    for (const x of DUR) { const e = F.efforts[x.key]; if (!e || !e.valid) continue; g.fillStyle = col[x.key]; g.globalAlpha = 0.3; g.fillRect(e.start / F.stream.n * w, 0, Math.max(3, (e.end - e.start) / F.stream.n * w), h); g.globalAlpha = 1; }
    g.strokeStyle = css('--ink-2'); g.lineWidth = 1; g.beginPath(); ds.xs.forEach((x, i) => { const px = x / F.stream.n * w, py = h - ds.ys[i] / max * (h - 6) - 3; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  }
  async function saveTest() {
    if (!canTest()) { toast('Débloque ton test pour calculer ton profil'); const pw = document.querySelector('.paywall'); if (pw) pw.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const weight = +$('tWeight').value; if (!(weight >= 35 && weight <= 160)) { toast('Indique ton poids du matin'); $('tWeight').focus(); return; }
    const efforts = {};
    for (const k of ['s1', 's2', 'p3', 'p6', 'p12']) {
      const p = +$('in_' + k).value; if (!p) continue;
      const e = { p, hr: +$('in_' + k + 'hr').value || null, src: (S.src[k] && S.src[k].src) || 'à la main' };
      if (k[0] === 's') { e.peak = +$('in_' + k + 'peak').value || null; e.talac = S.src[k] ? S.src[k].talac : null; if (p < 150 || p > 2500) { toast(`${LABELS[k]} : puissance invraisemblable`); return; } if (e.peak && e.peak < p) { toast(`${LABELS[k]} : le pic doit dépasser la moyenne`); return; } }
      else if (p < 60 || p > 800) { toast(`${LABELS[k]} : puissance invraisemblable`); return; }
      efforts[k] = e;
    }
    if (['p3', 'p6', 'p12'].filter(k => efforts[k]).length < 2) { toast('Il faut au moins deux efforts parmi 3, 6 et 12 minutes'); return; }
    const fm = $('tFatM').value, fat = fm !== 'none' && +$('tFat').value ? +$('tFat').value : null;
    const row = { athlete_id: S.subject.id, test_date: $('tDate').value || today(), weight_kg: weight, fat_pct: fat, fat_method: fat == null ? 'none' : fm, notes: $('tNotes').value.trim(), location: $('tLoc').value, efforts };
    const r = analyzeTest(row); if (r.error) { toast(r.error); return; }
    row.summary = summary(r);
    $('run').disabled = true;
    const { error } = await S.sb.from('tests').insert(row); $('run').disabled = false;
    if (error) { err(error); return; }
    if (!S.me.weight_kg) await S.sb.from('profiles').update({ weight_kg: weight }).eq('id', S.me.id);
    await refreshMe(); await loadSubjectData(); curTest = null; toast('Test enregistré'); location.hash = '#resultats';
  }

  // ---------- vue : résultats ----------
  S.views.resultats = async v => {
    if (!S.subject) { location.hash = '#athletes'; return; }
    if (!S.tests.length) { v.innerHTML = `<div class="head"><h1>Résultats</h1></div><div class="card empty"><p>Aucun test pour l'instant.</p>${isCoach() ? '' : '<a class="btn primary" href="#protocole">Voir le protocole</a>'}</div>`; return; }
    if (!curTest || !S.tests.find(t => t.id === curTest)) curTest = lastTest().id;
    const t = S.tests.find(x => x.id === curTest), i = S.tests.indexOf(t), r = analyzeTest(t), pr = i > 0 ? analyzeTest(S.tests[i - 1]) : null, prev = pr && !pr.error ? pr : null;
    if (r.error) { v.innerHTML = `<div class="note bad">${esc(r.error)}</div>`; return; }
    const d = disc(), bw = r.bw, ag = r.agreement === 'bon' ? 'ok' : r.agreement === 'moyen' ? 'warn' : 'bad';
    const pos = x => Math.min(100, Math.max(0, (x - 0.2) / 0.8 * 100));
    v.innerHTML = `<div class="head"><div><div class="eyebrow">${esc(fullName(S.subject))} · ${fmt(t.weight_kg, 1)} kg${t.fat_pct != null ? ' · ' + fmt(t.fat_pct, 1) + ' % MG' : ''} · ${t.location === 'home-trainer' ? 'test sur home trainer' : 'test sur route'}</div><h1>Profil du ${fmtDate(t.test_date)}</h1></div>
        <div class="row"><select id="selT" class="btn sm">${S.tests.slice().reverse().map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${fmtDate(x.test_date)}</option>`).join('')}</select><button class="btn sm primary" id="pdf">Télécharger le rapport PDF</button></div></div>
      ${tiles(r, prev)}<p class="tiny">Touche une valeur pour comprendre ce qu'elle veut dire et ce qui la fait bouger.${prev ? ' Les écarts sont calculés par rapport au test du ' + fmtDate(S.tests[i - 1].test_date) + '.' : ''}</p>
      <div class="grid">
        <div class="card"><header><h3>Ton profil glycolytique</h3><span class="tiny">${esc(d.name)}</span></header>
          <div class="gauge"><div class="range" style="left:${pos(d.lo)}%;width:${pos(d.hi) - pos(d.lo)}%"></div>${r.vlamaxEstimated ? `<div class="marker" style="left:${pos(r.vlamax)}%"><span>${fmt(r.vlamax, 2)}</span></div>` : ''}</div>
          <div class="gauge-scale"><span>0,2 endurant</span><span>0,6</span><span>explosif 1,0</span></div>
          <p class="small">${!r.vlamaxEstimated ? 'Sans sprint, la VLamax ne peut pas être estimée.' : r.vlamax > d.hi ? `Ta VLamax est au-dessus de la fourchette visée pour ta discipline (cadre blanc). La baisser ferait monter ton seuil et économiserait tes glucides.` : r.vlamax < d.lo ? `Ta VLamax est sous la fourchette visée (cadre blanc). Moteur très économe, mais il te manque de l'explosivité pour cette discipline.` : `Ta VLamax est dans la fourchette visée pour ta discipline (cadre blanc). Le levier principal devient la VO2max.`}</p>
          ${r.vlamaxSource !== 'sprint' ? `<p class="tiny">VLamax ${r.vlamaxSource === 'profil' ? 'déduite de tes efforts de 3, 6 et 12 minutes' : 'ajustée pour rester cohérente avec ta puissance critique'} : à confirmer avec deux sprints vraiment à fond.</p>` : ''}
          ${r.sprintRes ? `<dl class="kv"><dt>Meilleur sprint</dt><dd>${fmt(r.sprint.pMean)} W sur 20 s · ${fmt(r.sprint.pMean / bw, 1)} W/kg · pic ${fmt(r.sprint.peak)} W</dd><dt>Énergie du sprint</dt><dd>aérobie ${fmt(r.sprintRes.shares.aero * 100)} % · phosphocréatine ${fmt(r.sprintRes.shares.pcr * 100)} % · glycolyse ${fmt(r.sprintRes.shares.lactic * 100)} %</dd></dl>` : ''}</div>
        <div class="card"><header><h3>Fiabilité du test</h3>${r.agreement ? `<span class="pill ${ag}">concordance ${AGR[r.agreement]}</span>` : '<span class="pill">sans double vérification</span>'}</header>
          <p class="small">${r.ratioCpMlss != null ? `Deux lectures indépendantes de ton seuil : ta puissance critique, mesurée sur tes efforts (<strong class="num">${fmt(r.cp.cp)} W</strong>), et le modèle métabolique nourri par ton sprint (<strong class="num">${fmt(r.pmlssSprint)} W</strong>). Écart : ${fmt((r.ratioCpMlss - 1) * 100, 1)} %. On attend une puissance critique de 0 à 10 % au-dessus du seuil.` : `Sans sprint exploitable, ton seuil est calé sur ta puissance critique mesurée (<strong class="num">${fmt(r.cp.cp)} W</strong>). Refais les sprints au prochain test pour retrouver la double vérification.`}</p>
          <dl class="kv">${r.vlamaxSprint != null ? `<dt>VLamax d'après ton sprint</dt><dd>${fmt(r.vlamaxSprint, 2)}</dd>` : ''}<dt>VLamax d'après tes efforts longs</dt><dd>${fmt(r.vlamaxProfile, 2)}</dd><dt>Seuils ventilatoires (estimés)</dt><dd>SV1 ${fmt(r.sv1)} W · SV2 ${fmt(r.sv2)} W</dd><dt>FTP à régler dans tes applications</dt><dd>${fmt(r.pmlss)} W</dd><dt>1 min · 20 min · 60 min</dt><dd>${fmt(r.p1min)} · ${fmt(r.p20min)} · ${fmt(r.p60min)} W</dd></dl>
          ${r.notes.length ? `<ul class="notes">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
          <p class="tiny">Ces valeurs sont estimées depuis ta puissance. Même avec des mesures de laboratoire, ce modèle garde environ 20 W d'incertitude sur le seuil : lis surtout l'évolution d'un test à l'autre.</p></div>
      </div>
      <div class="grid">
        <div class="card"><header><h3>Tes zones</h3><span class="tiny">ancrées sur SL1, SL2 et PMA</span></header><div class="zones">${(r.zones || []).map(z => `<div class="zone" style="--zc:${ZC[z.n - 1]}"><span class="z">Z${z.n}</span><span><strong>${z.name}</strong><div class="d">${z.desc}</div></span><span class="w">${z.hi == null ? '> ' + fmt(z.lo) : fmt(z.lo) + ' à ' + fmt(z.hi)} W</span></div>`).join('')}</div></div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="card"><header><h3>Lactate à l'état stable</h3><span class="tiny">mmol/L, modèle</span></header><div class="chart"><canvas id="chLa"></canvas></div></div>
          <div class="card"><header><h3>Carburants</h3><span class="tiny">g/h</span></header><div class="chart"><canvas id="chFuel"></canvas></div></div></div>
      </div>
      ${S.tests.length > 1 ? `<div class="grid"><div class="card"><header><h3>Progression · VLamax et VO2max</h3></header><div class="chart"><canvas id="chH1"></canvas></div></div><div class="card"><header><h3>Progression · puissances</h3></header><div class="chart"><canvas id="chH2"></canvas></div></div></div>` : ''}
      <div class="card"><header><h3>Tous les tests</h3></header><div class="tablewrap"><table><thead><tr><th>Date</th><th class="num">Poids</th><th class="num">VLamax</th><th class="num">VO2max</th><th class="num">PMA</th><th class="num">SL1</th><th class="num">SL2</th><th class="num">FatMax</th><th class="num">Sprint</th><th class="num">3 min</th><th class="num">6 min</th><th class="num">12 min</th><th></th></tr></thead><tbody>
        ${S.tests.slice().reverse().map(x => { const s = x.summary || {}, e = x.efforts || {}; return `<tr><td>${fmtDate(x.test_date)}${x.notes ? `<div class="tiny">${esc(x.notes)}</div>` : ''}</td><td class="num">${fmt(x.weight_kg, 1)}</td><td class="num">${s.vlamax != null ? fmt(s.vlamax, 2) : '–'}</td><td class="num">${fmt(s.vo2max)}</td><td class="num">${fmt(s.pma)}</td><td class="num">${fmt(s.sl1)}</td><td class="num">${fmt(s.sl2)}</td><td class="num">${fmt(s.fatmax)}</td><td class="num">${fmt(Math.max(e.s1 ? e.s1.p : 0, e.s2 ? e.s2.p : 0) || null)}</td><td class="num">${fmt(e.p3 && e.p3.p)}</td><td class="num">${fmt(e.p6 && e.p6.p)}</td><td class="num">${fmt(e.p12 && e.p12.p)}</td><td>${S.demo ? '' : `<button class="btn sm danger" data-del="${x.id}">Supprimer</button>`}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    bindTiles(v, r);
    $('selT').addEventListener('change', () => { curTest = $('selT').value; route(); });
    $('pdf').addEventListener('click', () => pdf(t, r));
    let armed = null;
    v.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { if (armed !== b.dataset.del) { armed = b.dataset.del; b.textContent = 'Confirmer'; setTimeout(() => { armed = null; b.textContent = 'Supprimer'; }, 4000); return; } const { error } = await S.sb.from('tests').delete().eq('id', b.dataset.del); if (error) return err(error); await loadSubjectData(); curTest = null; route(); }));
    laChart('chLa', r, null); fuelChart('chFuel', r, null);
    if (S.tests.length > 1) {
      const rows = S.tests.map(x => ({ x, s: x.summary || {} })), labels = rows.map(o => fmtDate(o.x.test_date));
      const o1 = opts('', 'VLamax'); o1.scales.y2 = { position: 'right', ticks: { color: css('--ink-2') }, grid: { display: false }, title: { display: true, text: 'VO2max', color: css('--ink-2') } };
      chart('chH1', { type: 'line', data: { labels, datasets: [{ label: 'VLamax', data: rows.map(o => o.s.vlamax), borderColor: css('--gly'), backgroundColor: css('--gly'), tension: 0.25 }, { label: 'VO2max', data: rows.map(o => o.s.vo2max), borderColor: css('--aero'), backgroundColor: css('--aero'), yAxisID: 'y2', tension: 0.25 }] }, options: o1 });
      chart('chH2', { type: 'line', data: { labels, datasets: [['PMA', 'pma', '--aero'], ['SL2', 'sl2', '--la'], ['SL1', 'sl1', '--warn'], ['FatMax', 'fatmax', '--fat']].map(([l, k, c]) => ({ label: l, data: rows.map(o => o.s[k]), borderColor: css(c), backgroundColor: css(c), tension: 0.25 })) }, options: opts('', 'W') });
    }
  };
  function laChart(id, r, sim) {
    const o = opts('Puissance (W)', 'mmol/L'); o.scales.y.min = 0; o.scales.y.max = 8; o.scales.x.type = 'linear';
    const ds = [{ label: 'Lactate', data: r.curve.map(c => ({ x: c.P, y: +Math.min(c.la, 8).toFixed(2) })), borderColor: css('--la'), backgroundColor: css('--la') + '22', fill: !sim, pointRadius: 0, tension: 0.3 }];
    if (sim) ds.push({ label: 'Simulé', data: sim.curve.map(c => ({ x: c.P, y: +Math.min(c.la, 8).toFixed(2) })), borderColor: css('--ink'), borderDash: [6, 4], pointRadius: 0, tension: 0.3 });
    else ds.push({ label: 'SL1', data: [{ x: r.lt1 || r.sl1, y: r.laLT1 }], borderColor: css('--warn'), backgroundColor: css('--warn'), pointRadius: 6, showLine: false });
    chart(id, { type: 'line', data: { datasets: ds }, options: o });
  }
  function fuelChart(id, r, sim) {
    const o = opts('Puissance (W)', 'g/h'); o.scales.x.type = 'linear'; o.scales.y.min = 0;
    const mk = (src, k, l, c, dash) => ({ label: l, data: src.curve.map(p => ({ x: p.P, y: Math.round(p[k]) })), borderColor: css(c), backgroundColor: css(c), borderDash: dash ? [6, 4] : [], pointRadius: 0, tension: 0.3 });
    const ds = [mk(r, 'choGh', 'Glucides', '--gly'), mk(r, 'fatGh', 'Graisses', '--fat')];
    if (sim) ds.push(mk(sim, 'choGh', 'Glucides simulés', '--gly', 1), mk(sim, 'fatGh', 'Graisses simulées', '--fat', 1));
    chart(id, { type: 'line', data: { datasets: ds }, options: o });
  }

  // ---------- rapport PDF ----------
  async function pdf(t, r) {
    if (typeof html2pdf === 'undefined') { toast('Préparation du PDF…'); try { await loadScript('vendor/html2pdf.bundle.min.js'); } catch (e) { return err(e); } }
    const el = $('report'), bw = r.bw, d = disc();
    const img = (cfg) => { const c = document.createElement('canvas'); c.width = 700; c.height = 320; c.style.cssText = 'position:fixed;left:-9999px;width:700px;height:320px'; document.body.appendChild(c); const ch = new Chart(c, cfg); const u = ch.toBase64Image('image/png', 1); ch.destroy(); c.remove(); return u; };
    const lo = (y) => ({ responsive: false, animation: false, devicePixelRatio: 2, plugins: { legend: { labels: { color: '#111827' } } }, scales: { x: { type: 'linear', title: { display: true, text: 'Puissance (W)' } }, y: { min: 0, title: { display: true, text: y } } } });
    const o1 = lo('mmol/L'); o1.scales.y.max = 8;
    const i1 = img({ type: 'line', data: { datasets: [{ label: 'Lactate à l\'état stable', data: r.curve.map(c => ({ x: c.P, y: Math.min(c.la, 8) })), borderColor: '#e11d48', pointRadius: 0, tension: 0.3 }] }, options: o1 });
    const i2 = img({ type: 'line', data: { datasets: [{ label: 'Glucides (g/h)', data: r.curve.map(c => ({ x: c.P, y: c.choGh })), borderColor: '#ea580c', pointRadius: 0, tension: 0.3 }, { label: 'Graisses (g/h)', data: r.curve.map(c => ({ x: c.P, y: c.fatGh })), borderColor: '#65a30d', pointRadius: 0, tension: 0.3 }] }, options: lo('g/h') });
    const cell = (l, v, u) => `<div><span>${l}</span><b>${v}</b>${u}</div>`;
    el.innerHTML = `<div class="rp"><h1>MetaCyclist · Profil métabolique</h1><p>${esc(fullName(S.subject))} · test du ${fmtDate(t.test_date)} · ${fmt(t.weight_kg, 1)} kg${t.fat_pct != null ? ' · masse grasse ' + fmt(t.fat_pct, 1) + ' % (' + esc(FAT[t.fat_method]) + ')' : ''} · ${esc(d.name)}</p>
      <h2>Valeurs clés</h2><div class="rt">${cell('VLamax', r.vlamaxEstimated ? fmt(r.vlamax, 2) : '–', 'mmol/L/s')}${cell('VO2max estimée', fmt(r.vo2max), 'ml/kg/min')}${cell('PMA', fmt(r.pma), 'W · ' + fmt(r.pma / bw, 2) + ' W/kg')}${cell('SL2 (seuil)', fmt(r.pmlss), 'W · ' + fmt(r.pmlss / bw, 2) + ' W/kg')}${cell('SL1', fmt(r.lt1), 'W · ' + fmt(r.lt1 / bw, 2) + ' W/kg')}${cell('FatMax', r.fatmax ? fmt(r.fatmax.P) : '–', 'W · ' + (r.fatmax ? fmt(r.fatmax.fatGh) : '–') + ' g/h')}${cell('Glucides au seuil', fmt(r.choMLSS), 'g/h')}${cell("CP · W'", fmt(r.cp.cp), 'W · ' + fmt(r.cp.wprime / 1000, 1) + ' kJ')}</div>
      <p style="margin-top:8px">${r.ratioCpMlss != null ? `Concordance entre puissance critique mesurée et seuil modélisé : <b>${AGR[r.agreement]}</b> (écart ${fmt((r.ratioCpMlss - 1) * 100, 1)} %).` : 'Seuil calé sur la puissance critique mesurée (pas de sprint exploitable).'}${r.vlamaxSource !== 'sprint' ? ' VLamax ' + (r.vlamaxSource === 'profil' ? 'déduite des efforts longs.' : 'ajustée sur la puissance critique.') : ''}</p><p>Fourchette de VLamax visée pour la discipline : ${fmt(d.lo, 2)} à ${fmt(d.hi, 2)}.</p>
      <div class="two"><div><h2>Zones de puissance</h2><table><tbody>${(r.zones || []).map(z => `<tr><td><b>Z${z.n}</b> ${z.name}</td><td style="text-align:right">${z.hi == null ? '> ' + fmt(z.lo) : fmt(z.lo) + ' à ' + fmt(z.hi)} W</td></tr>`).join('')}</tbody></table></div>
      <div><h2>Efforts du test</h2><table><tbody>${['s1', 's2', 'p3', 'p6', 'p12'].filter(k => t.efforts[k]).map(k => `<tr><td>${LABELS[k]}</td><td style="text-align:right">${fmt(t.efforts[k].p)} W${t.efforts[k].peak ? ' (pic ' + fmt(t.efforts[k].peak) + ')' : ''}</td><td style="text-align:right">${t.efforts[k].hr ? fmt(t.efforts[k].hr) + ' bpm' : ''}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="two"><div><h2>Lactate</h2><img src="${i1}" alt=""></div><div><h2>Carburants</h2><img src="${i2}" alt=""></div></div>
      ${S.tests.length > 1 ? `<h2>Historique</h2><table><thead><tr><th>Date</th><th>Poids</th><th>VLamax</th><th>VO2max</th><th>PMA</th><th>SL1</th><th>SL2</th><th>FatMax</th></tr></thead><tbody>${S.tests.map(x => { const s = x.summary || {}; return `<tr><td>${fmtDate(x.test_date)}</td><td>${fmt(x.weight_kg, 1)}</td><td>${s.vlamax != null ? fmt(s.vlamax, 2) : '–'}</td><td>${fmt(s.vo2max)}</td><td>${fmt(s.pma)}</td><td>${fmt(s.sl1)}</td><td>${fmt(s.sl2)}</td><td>${fmt(s.fatmax)}</td></tr>`; }).join('')}</tbody></table>` : ''}
      <p class="foot">Valeurs estimées par un modèle (Mader) à partir de la puissance, sans mesure de lactate ni d'échanges gazeux. Elles servent au suivi dans le temps, avec le même protocole et la même route. VO2max, VLamax, SL1 et les seuils ventilatoires ne remplacent pas un test en laboratoire.</p></div>`;
    toast('Préparation du PDF…');
    const y0 = window.scrollY; window.scrollTo(0, 0); el.classList.add('show');
    await Promise.all(Array.from(el.querySelectorAll('img')).map(im => im.decode ? im.decode().catch(() => {}) : null));
    try { await html2pdf().set({ margin: 8, filename: `MetaCyclist ${fullName(S.subject)} ${t.test_date}.pdf`, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0, windowWidth: 800 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'] } }).from(el.firstElementChild).save(); toast('Rapport téléchargé'); }
    catch (e) { err(e); }
    finally { el.classList.remove('show'); window.scrollTo(0, y0); }
  }

  // ---------- vue : MetaLab ----------
  S.views.lab = async v => {
    if (!S.subject) { location.hash = '#athletes'; return; }
    const t = lastTest(), r = lastResult();
    if (!r) { v.innerHTML = `<div class="head"><h1>MetaLab</h1></div><div class="card empty"><p>Le MetaLab part de ton dernier test. Fais d'abord un test.</p></div>`; return; }
    const bw0 = r.bw, fat0 = t.fat_pct == null ? null : +t.fat_pct, vo2abs = r.vo2max * bw0, d = disc();
    const vla0 = +r.vlamax.toFixed(2), base = M.profileFrom(bw0, r.vo2max, vla0, fat0), ratioCp = r.cp.cp / r.pmlss;
    if (!S.lab) S.lab = { vla: +r.vlamax.toFixed(2), vo2: 0, dw: 0 };
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Simulateur</div><h1>MetaLab</h1></div><button class="btn sm" id="reset">Revenir à mon profil</button></div>
      <p class="lead">Bouge un curseur et regarde ce que ça change sur le reste. C'est le même modèle que ton rapport : il montre la direction et l'ordre de grandeur, pas une promesse.</p>
      <div class="grid" style="grid-template-columns:minmax(280px,380px) 1fr">
        <div class="card">
          <div class="slider c-gly"><label for="sVla">VLamax <button class="q btn ghost" data-x="vlamax" style="padding:0 6px;border-radius:50%">?</button></label><output id="oVla"></output><input id="sVla" type="range" min="0.2" max="1" step="0.01"><span class="tiny">Fourchette de ta discipline : ${fmt(d.lo, 2)} à ${fmt(d.hi, 2)}</span></div>
          <div class="slider c-aero"><label for="sVo2">VO2max <button class="q btn ghost" data-x="vo2max" style="padding:0 6px;border-radius:50%">?</button></label><output id="oVo2"></output><input id="sVo2" type="range" min="-8" max="12" step="0.5"><span class="tiny">Repère : +8,7 % en 10 semaines d'intervalles courts chez des cyclistes entraînés. Chez les élites, la marge est bien plus mince.</span></div>
          <div class="slider c-fat"><label for="sW">Poids${fat0 != null ? ' (masse grasse)' : ''}</label><output id="oW"></output><input id="sW" type="range" min="-8" max="4" step="0.5"><span class="tiny">${fat0 != null ? `Le poids perdu ou pris est compté en masse grasse (aujourd'hui ${fmt(fat0, 1)} %)` : 'À moteur égal : la VO2max par kilo change avec le poids'}</span></div>
          <div class="row"><button class="btn sm" data-p="vla">VLamax −0,10</button><button class="btn sm" data-p="vo2">VO2max +3</button><button class="btn sm" data-p="w">−2 kg</button></div>
          <div class="note" id="labText"></div>
        </div>
        <div class="card"><div class="cmp" id="cmp"></div></div>
      </div>
      <div class="card hidden" id="labHowCard"><header><h3>Comment y arriver</h3><span class="tiny">types de séances, à lire avec tes zones</span></header><div class="how" id="labHow"></div></div>
      <div class="grid"><div class="card"><header><h3>Lactate</h3><span class="tiny">trait plein : aujourd'hui · pointillé : simulé</span></header><div class="chart"><canvas id="lLa"></canvas></div></div><div class="card"><header><h3>Carburants</h3><span class="tiny">g/h</span></header><div class="chart"><canvas id="lFu"></canvas></div></div></div>
      <div class="grid">${['vlamax', 'vo2max', 'fatmax'].map(k => `<div class="card"><h3>${X[k].title}</h3><p class="small muted">${esc(X[k].impact)}</p><button class="btn sm" data-x="${k}">En savoir plus</button></div>`).join('')}</div>`;
    const baseView = { curve: base.curve, lt1: base.sl1 };
    function draw() {
      const L = S.lab, bw = bw0 + L.dw, fat = fat0 == null ? null : Math.max(4, (bw0 * fat0 / 100 + L.dw) / bw * 100);
      const vo2 = (vo2abs / bw) + L.vo2, sim = M.profileFrom(bw, vo2, L.vla, fat);
      $('sVla').value = L.vla; $('sVo2').value = L.vo2; $('sW').value = L.dw;
      $('oVla').textContent = fmt(L.vla, 2); $('oVo2').textContent = `${fmt(vo2, 1)}`; $('oW').textContent = `${fmt(bw, 1)} kg`;
      if (!sim.sl2) { $('cmp').innerHTML = '<div class="note bad" style="grid-column:1/-1">Combinaison hors du domaine du modèle.</div>'; return; }
      const rows = [['PMA', base.pma, sim.pma, 0, 'W'], ['SL2 · seuil', base.sl2, sim.sl2, 0, 'W'], ['SL2 par kilo', base.sl2 / bw0, sim.sl2 / bw, 2, 'W/kg'], ['SL1', base.sl1, sim.sl1, 0, 'W'], ['FatMax', base.fatmax.P, sim.fatmax.P, 0, 'W'], ['Graisses à FatMax', base.fatmax.fatGh, sim.fatmax.fatGh, 0, 'g/h'], ['Glucides au seuil', base.choSl2, sim.choSl2, 0, 'g/h'], ['Glucides à ' + fmt(base.sl1) + ' W', M.steadyState(base.sl1, { bw: bw0, vo2max: r.vo2max, vlamax: vla0, comp: base.comp }).choGh, (M.steadyState(Math.min(base.sl1, sim.sl2 * 0.99), { bw, vo2max: vo2, vlamax: L.vla, comp: sim.comp }) || {}).choGh, 0, 'g/h', true], ['Puissance 20 min', r.p20min, sim.sl2 * ratioCp + r.cp.wprime / 1200, 0, 'W'], ['Seuil en % de VO2max', base.pctSl2 * 100, sim.pctSl2 * 100, 0, '%']];
      $('cmp').innerHTML = `<div class="h">Paramètre</div><div class="h v">Aujourd'hui</div><div class="h v">Simulé</div><div class="h delta">Écart</div>` + rows.map(([l, a, b, dd, u, inv]) => { const df = b - a, zero = Math.abs(df) < Math.pow(10, -dd) / 2; const good = inv ? df < 0 : df > 0; return `<div>${l}</div><div class="v muted">${fmt(a, dd)}</div><div class="v new">${fmt(b, dd)} <span class="tiny" style="margin-left:4px">${u}</span></div><div class="delta ${zero ? 'muted' : good ? 'up' : 'down'}">${zero ? '=' : (df > 0 ? '+' : '') + fmt(df, dd)}</div>`; }).join('');
      const dS = sim.sl2 - base.sl2, parts = [];
      if (Math.abs(L.vla - vla0) >= 0.005) parts.push(L.vla < vla0 ? `Avec une VLamax plus basse, tes muscles produisent moins de lactate à chaque intensité : le seuil monte, FatMax aussi, et tu brûles moins de glucides. Le prix : moins de puissance sur les efforts très courts.${L.vla < d.lo ? ' Attention, tu passes sous la fourchette de ta discipline : tu risques de manquer de punch.' : ''}` : `Avec une VLamax plus haute, tu gagnes en explosivité mais le seuil descend et tu consommes plus de glucides.${L.vla > d.hi ? ' Tu sors de la fourchette de ta discipline par le haut.' : ''}`);
      if (Math.abs(L.vo2) >= 0.5) parts.push(L.vo2 > 0 ? 'Une VO2max plus haute relève le plafond : PMA, seuils et FatMax montent ensemble.' : 'Une VO2max plus basse abaisse tout l\'édifice.');
      if (Math.abs(L.dw) >= 0.5) parts.push(L.dw < 0 ? 'À moteur égal, moins de poids augmente surtout les watts par kilo : décisif en montée, presque neutre sur le plat.' : 'Plus de poids pénalise surtout les watts par kilo en montée.');
      $('labText').innerHTML = parts.length ? `${parts.map(esc).join(' ')} <strong>Bilan sur le seuil : ${dS >= 0 ? '+' : ''}${fmt(dS)} W.</strong>` : 'Ton profil actuel. Bouge un curseur pour simuler un progrès.';
      const SE = window.SESSIONS, li = list => list.map(id => `<li><strong>${esc(SE[id].n)}</strong> : ${esc(SE[id].d)}</li>`).join(''), how = [];
      if (L.vla < vla0 - 0.005) how.push(`<div><h4>Faire baisser la VLamax</h4><ul class="notes">${li(['z2', 'tempo', 'sit'])}</ul><p class="tiny">Repère : dans une étude, 6 semaines de sprints de 30 s ont suffi à la faire baisser chez tous les participants. Le reste vient surtout de l'expérience des entraîneurs.</p></div>`);
      if (L.vla > vla0 + 0.005) how.push(`<div><h4>Faire monter la VLamax</h4><ul class="notes">${li(['sprint', 'force'])}</ul><p class="tiny">Peu d'études ici : ce sont des pratiques de terrain. Garde ton volume d'endurance pour ne pas perdre ton seuil.</p></div>`);
      if (L.vo2 >= 0.5) how.push(`<div><h4>Faire monter la VO2max</h4><ul class="notes">${li(['i3030', 'i3015', 'long', 'z2'])}</ul><p class="tiny">Deux séances d'intensité par semaine suffisent, le reste en endurance.${L.vo2 / (vo2abs / bw0) > 0.1 ? ' Le gain que tu simules dépasse ce que les études montrent en quelques mois.' : ''}</p></div>`);
      if (L.dw <= -0.5) how.push(`<div><h4>Perdre du poids sans perdre de moteur</h4><ul class="notes"><li>Lentement, et en dehors des blocs intenses et des semaines de course.</li><li>Garde les glucides autour des séances dures : c'est le reste de la journée qui s'ajuste.</li><li>Si la puissance baisse ou si la fatigue s'installe, tu es allé trop loin.</li></ul><p class="tiny">Au-delà de 2 à 3 kg, fais-toi accompagner par un professionnel de santé ou de nutrition.</p></div>`);
      const zs = [...new Set((how.join(' ').match(/Z[1-7]/g) || []).map(z => +z[1]))].sort();
      $('labHow').innerHTML = how.join('') + (zs.length && r.zones ? `<p class="tiny" style="grid-column:1/-1">Tes zones aujourd'hui : ${zs.map(n => { const z = r.zones[n - 1]; return `Z${n} ${z.hi == null ? '> ' + fmt(z.lo) : fmt(z.lo) + ' à ' + fmt(z.hi)} W`; }).join(' · ')}</p>` : '');
      $('labHowCard').classList.toggle('hidden', !how.length);
      laChart('lLa', baseView, sim); fuelChart('lFu', base, sim);
    }
    const on = (id, k) => $(id).addEventListener('input', e => { S.lab[k] = +e.target.value; draw(); });
    on('sVla', 'vla'); on('sVo2', 'vo2'); on('sW', 'dw');
    v.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { const L = S.lab; if (b.dataset.p === 'vla') L.vla = Math.max(0.2, +(L.vla - 0.1).toFixed(2)); if (b.dataset.p === 'vo2') L.vo2 = Math.min(12, L.vo2 + 3); if (b.dataset.p === 'w') L.dw = Math.max(-8, L.dw - 2); draw(); }));
    $('reset').addEventListener('click', () => { S.lab = { vla: +r.vlamax.toFixed(2), vo2: 0, dw: 0 }; draw(); });
    bindTiles(v, r); draw();
  };

  // ---------- vue : profil et courses ----------
  S.views.profil = async v => {
    if (!S.subject) { location.hash = '#athletes'; return; }
    const p = S.subject, own = p.id === S.me.id;
    v.innerHTML = `<div class="head"><div><div class="eyebrow">${own ? 'Mon compte' : 'Fiche athlète'}</div><h1>${esc(fullName(p))}</h1></div></div>
      <form class="card" id="fP"><h3>Profil</h3><div class="form">
        <div class="field"><label for="pf">Prénom</label><input id="pf" value="${esc(p.first_name)}" required></div>
        <div class="field"><label for="pl">Nom</label><input id="pl" value="${esc(p.last_name)}" required></div>
        <div class="field"><label for="pe">E-mail</label><input id="pe" value="${esc(p.email)}" disabled></div>
        <div class="field"><label for="ps">Sexe</label><select id="ps"><option value="">–</option><option value="M" ${p.sex === 'M' ? 'selected' : ''}>Homme</option><option value="F" ${p.sex === 'F' ? 'selected' : ''}>Femme</option></select></div>
        <div class="field"><label for="pb">Année de naissance</label><input id="pb" type="number" inputmode="numeric" min="1930" max="2015" value="${p.birth_year || ''}"></div>
        <div class="field"><label for="ph">Taille</label><input id="ph" type="number" inputmode="decimal" min="120" max="230" value="${p.height_cm || ''}"><span class="unit">cm</span></div>
        <div class="field"><label for="pw">Poids</label><input id="pw" type="number" inputmode="decimal" min="35" max="160" step="0.1" value="${p.weight_kg || ''}"><span class="unit">kg</span></div>
        <div class="field"><label for="pd">Discipline visée</label><select id="pd">${M.DISCIPLINES.map(x => `<option value="${x.id}" ${x.id === p.discipline ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        ${isCoach() ? `<div class="field"><label for="pi">Identifiant Intervals.icu</label><input id="pi" value="${esc(p.intervals_athlete_id || '')}" placeholder="i123456"></div>` : ''}
      </div><div class="row"><button class="btn primary">Enregistrer</button></div></form>
      <div class="card"><header><h3>Courses et objectifs</h3><span class="tiny">A : objectif principal · B : important · C : préparation</span></header>
        <div class="tablewrap"><table><thead><tr><th>Date</th><th>Course</th><th>Priorité</th><th class="num">Distance</th><th class="num">Dénivelé</th><th></th></tr></thead><tbody>${S.races.map(x => `<tr><td class="num">${fmtDate(x.race_date)}${x.race_date >= today() ? ` <span class="tiny">J-${daysTo(x.race_date)}</span>` : ''}</td><td><strong>${esc(x.name)}</strong>${x.kind ? `<div class="tiny">${esc(x.kind)}</div>` : ''}</td><td><span class="pill ${x.priority === 'A' ? 'gly' : ''}">${x.priority}</span></td><td class="num">${x.distance_km ? fmt(x.distance_km) + ' km' : '–'}</td><td class="num">${x.elevation_m ? fmt(x.elevation_m) + ' m' : '–'}</td><td><button class="btn sm danger" data-rd="${x.id}">Retirer</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Aucune course pour l\'instant.</td></tr>'}</tbody></table></div>
        <form id="fR" class="form"><div class="field"><label for="rn">Nom de la course</label><input id="rn" required></div><div class="field"><label for="rd">Date</label><input id="rd" type="date" required></div>
          <div class="field"><label for="rp">Priorité</label><select id="rp"><option>A</option><option selected>B</option><option>C</option></select></div><div class="field"><label for="rk">Type</label><input id="rk" placeholder="Cyclosportive, CLM, course en ligne"></div>
          <div class="field"><label for="rkm">Distance</label><input id="rkm" type="number" inputmode="decimal" min="0"><span class="unit">km</span></div><div class="field"><label for="rel">Dénivelé</label><input id="rel" type="number" inputmode="numeric" min="0"><span class="unit">m</span></div>
          <div class="field full"><button class="btn">Ajouter la course</button></div></form></div>
      ${own ? `<div class="card"><header><h3>Mon accès, mes données</h3></header>
        <dl class="kv"><dt>Accès</dt><dd>${p.plan === 'coached' ? 'Coaché par Robin : tests inclus' : p.credits > 0 || unlocked(p) ? 'Test débloqué' : 'Compte public : un test se débloque à l\'unité'}</dd><dt>Accord sur les données de santé</dt><dd>${p.health_consent_at ? 'donné le ' + fmtDate(p.health_consent_at) : '–'}</dd></dl>
        ${accessCard()}
        <div class="row"><button class="btn" id="expData">Télécharger mes données</button><button class="btn danger" id="delAcc">Supprimer mon compte</button></div>
        <p class="tiny">Tes fichiers .fit ne sont jamais envoyés : seules les valeurs des efforts sont enregistrées. <button class="link" data-legal="confidentialite">Politique de confidentialité</button> · <button class="link" data-legal="conditions">Conditions d'utilisation</button> · <button class="link" data-legal="mentions">Mentions légales</button></p></div>` : ''}`;
    $('fP').addEventListener('submit', async ev => {
      ev.preventDefault();
      const up = { first_name: $('pf').value.trim(), last_name: $('pl').value.trim(), sex: $('ps').value || null, birth_year: +$('pb').value || null, height_cm: +$('ph').value || null, weight_kg: +$('pw').value || null, discipline: $('pd').value };
      if ($('pi')) up.intervals_athlete_id = $('pi').value.trim() || null;
      const { data, error } = await S.sb.from('profiles').update(up).eq('id', p.id).select().single(); if (error) return err(error);
      S.subject = data; if (own) S.me = data; toast('Profil enregistré'); if (own && !S.tests.length) location.hash = '#accueil'; else route();
    });
    $('fR').addEventListener('submit', async ev => { ev.preventDefault(); const { error } = await S.sb.from('races').insert({ athlete_id: p.id, name: $('rn').value.trim(), race_date: $('rd').value, priority: $('rp').value, kind: $('rk').value.trim(), distance_km: +$('rkm').value || null, elevation_m: +$('rel').value || null }); if (error) return err(error); await loadSubjectData(); route(); });
    v.querySelectorAll('[data-rd]').forEach(b => b.addEventListener('click', async () => { const { error } = await S.sb.from('races').delete().eq('id', b.dataset.rd); if (error) return err(error); await loadSubjectData(); route(); }));
    if (!own) return;
    bindAccess();
    $('expData').addEventListener('click', () => {
      const out = { export_du: new Date().toISOString(), profil: S.me, tests: S.tests, courses: S.races };
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })); a.download = `metacyclist-mes-donnees-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Données téléchargées');
    });
    $('delAcc').addEventListener('click', () => {
      $('sheetBody').innerHTML = `<div class="row between"><h2>Supprimer mon compte</h2><button class="btn sm ghost" id="shClose">Annuler</button></div>
        <p>Ton profil, tous tes tests, tes courses et ton plan seront effacés définitivement. C'est immédiat et ça ne peut pas être annulé.</p>
        <p class="small muted">Pense à télécharger tes données ou ton rapport PDF avant.</p>
        <div class="field"><label for="delTxt">Pour confirmer, écris SUPPRIMER</label><input id="delTxt" autocomplete="off"></div>
        <div class="row"><button class="btn danger" id="delGo" disabled>Supprimer définitivement</button></div>`;
      const sh = $('sheet'); sh.showModal();
      $('shClose').addEventListener('click', () => sh.close());
      $('delTxt').addEventListener('input', () => { $('delGo').disabled = $('delTxt').value.trim().toUpperCase() !== 'SUPPRIMER'; });
      $('delGo').addEventListener('click', async () => {
        $('delGo').disabled = true;
        const { error } = await S.sb.rpc('delete_my_account');
        if (error) { $('delGo').disabled = false; return err(error); }
        sh.close(); window.MC.ls.del('mc-known');
        try { await S.sb.auth.signOut({ scope: 'local' }); } catch (e) { }
        toast('Compte supprimé. Toutes tes données ont été effacées.');
      });
    });
  };

  // ---------- démarrage ----------
  function start() {
    if (!window.supabase) { app.innerHTML = '<div class="empty" style="padding-top:30vh"><p>Impossible de charger l\'application. Vérifie ta connexion et recharge la page.</p></div>'; return; }
    if (!window.LEGAL || !window.MC.publicRoute) { if (!sessionStorage.getItem('mc-stale')) { sessionStorage.setItem('mc-stale', '1'); location.reload(); } return; }
    const ls = window.MC.ls;
    // Lien d'invitation du coach (?coach=CODE) : le code est gardé le temps de l'inscription, puis retiré de l'adresse.
    const q = new URLSearchParams(location.search), code = q.get('coach');
    if (code) { ls.set('mc-invite', code.trim()); history.replaceState(null, '', location.pathname + location.hash); }
    // Retour d'un lien reçu par e-mail : erreur (lien expiré) ou première confirmation.
    const hp = new URLSearchParams((location.hash || '').slice(1));
    if (hp.get('error') || hp.get('error_code')) { S.linkError = hp.get('error_code') || hp.get('error'); history.replaceState(null, '', location.pathname); }
    if (hp.get('type') === 'signup') S.welcome = true;
    S.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
    S.sb.auth.onAuthStateChange((event, session) => {
      const was = S.session && S.session.user.id;
      S.session = session;
      if (event === 'PASSWORD_RECOVERY') { S.recovery = true; window.MC.renderAuth('new'); return; }
      if (S.recovery) return;
      if (!session) {
        if (S.demo) return;
        S.me = null; S.subject = null;
        const h = (location.hash || '').slice(1);
        if (h === 'exemple') return window.MC.startDemo();
        if (h && !['connexion', 'inscription', 'oubli', 'confirmation', 'decouvrir'].includes(h)) history.replaceState(null, '', location.pathname);
        window.MC.publicRoute(); return;
      }
      if (was !== session.user.id || !S.me || S.demo) setTimeout(enter, 0);
    });
  }

  window.MC = { S, $, fmt, esc, fmtDate, today, daysTo, toast, copy, err, css, chart, opts, analyzeTest, summary, loadSubjectData, lastTest, lastResult, fullName, route, redirectUrl, disc, nextRace, start, FAT, translate, tiles, bindTiles, shell, enter, dispatch, refreshMe, canTest, DEMO_ROUTES };
})();
