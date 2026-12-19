/* Interface coach : athlètes, bibliothèque, séances (watts, difficulté, file d'envoi), plan par phases.
   Les données viennent de tables que seul le compte coach peut lire. */
(function () {
  'use strict';
  const { S, $, fmt, esc, fmtDate, today, daysTo, toast, copy, err, css, chart, opts, fullName } = window.MC;
  const E = window.Engine, M = window.Model;
  const C = { library: null, sel: { lib: null, level: 0 }, plan: null, draft: null };
  const FX = { vo2: 'VO2max', vla: 'VLamax', sl2: 'SL2', sl1: 'SL1', fat: 'FatMax' };
  const DAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const dayName = iso => DAYS[(new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7];
  const sc = s => s <= 4 ? 's-lo' : s <= 7 ? 's-mid' : 's-hi';
  const hm = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };

  async function library() {
    if (C.library) return C.library;
    const { data, error } = await S.sb.from('workout_library').select('data').order('position');
    if (error) throw error;
    const pack = data.find(x => x.data && x.data.gz);
    if (pack) { // bibliothèque stockée compressée (gzip + base64)
      const bytes = Uint8Array.from(atob(pack.data.gz), c => c.charCodeAt(0));
      const ds = new DecompressionStream('gzip'), w = ds.writable.getWriter(); w.write(bytes); w.close();
      C.library = JSON.parse(await new Response(ds.readable).text());
      // les lignes ajoutées une à une complètent le paquet : séance entière, ou seulement les champs à corriger
      for (const x of data) { if (!x.data || x.data.gz || !x.data.id) continue; const i = C.library.findIndex(w => w.id === x.data.id); if (i >= 0) C.library[i] = Object.assign({}, C.library[i], x.data); else C.library.push(x.data); }
    } else C.library = data.map(x => x.data);
    return C.library;
  }
  const fxChips = w => `<div class="fx">${Object.entries(w.effects || {}).filter(([, v]) => v).map(([k, v]) => `<span class="pill ${v > 0 ? (k === 'vla' ? 'gly' : 'ok') : (k === 'vla' ? 'aero' : 'bad')}">${FX[k]} ${v > 0 ? '↑'.repeat(v) : '↓'.repeat(-v)}</span>`).join('')}</div>`;

  // ---------- liens d'inscription : un pour les coachés (accès inclus), un public (test à débloquer) ----------
  function links(code) {
    const base = window.MC.redirectUrl(), sh = $('sheet');
    const draw = () => {
      const coachLink = code ? `${base}?coach=${encodeURIComponent(code)}` : null;
      $('sheetBody').innerHTML = `<div class="row between"><h2>Liens d'inscription</h2><button class="btn sm ghost" id="lClose">Fermer</button></div>
        <div><h4>Pour tes coachés</h4><p class="small muted">Accès inclus, tests illimités, et tu vois leurs résultats. À envoyer toi-même, pas à publier : toute personne qui s'inscrit avec ce lien devient coachée.</p>
          ${coachLink ? `<pre class="wk">${esc(coachLink)}</pre><div class="row"><button class="btn primary sm" id="lcCopy">Copier le lien coachés</button><button class="btn sm ghost" id="lcNew">Changer le code</button></div>` : '<div class="row"><button class="btn primary sm" id="lcNew">Créer le lien coachés</button></div>'}</div>
        <div><h4>Public · Instagram, bouche à oreille</h4><p class="small muted">Arrive sur la page d'accueil avec l'exemple de rapport. Le compte est gratuit, le test se débloque avec un crédit.</p>
          <pre class="wk">${esc(base)}</pre><div class="row"><button class="btn sm" id="lpCopy">Copier le lien public</button><button class="btn sm" id="leCopy">Copier le lien vers l'exemple</button></div></div>
        <p class="tiny">Quelqu'un s'est inscrit avec le mauvais lien ? Bouton « Gérer » sur sa ligne : tu changes son accès en un clic.</p>`;
      $('lClose').addEventListener('click', () => sh.close());
      if ($('lcCopy')) $('lcCopy').addEventListener('click', () => copy(coachLink, 'Lien coachés copié'));
      $('lpCopy').addEventListener('click', () => copy(base, 'Lien public copié'));
      $('leCopy').addEventListener('click', () => copy(base + '#exemple', "Lien vers l'exemple copié"));
      let armed = false;
      $('lcNew').addEventListener('click', async ev => {
        if (code && !armed) { armed = true; ev.target.textContent = "Confirmer : l'ancien lien ne marchera plus"; return; }
        const fresh = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(16).padStart(2, '0')).join('');
        const ins = await S.sb.from('invites').insert({ code: fresh, label: 'Lien coachés' }); if (ins.error) return err(ins.error);
        if (code) { const off = await S.sb.from('invites').update({ active: false }).eq('code', code); if (off.error) return err(off.error); }
        code = fresh; toast('Nouveau lien coachés prêt'); draw();
      });
    };
    draw(); sh.showModal();
  }

  // ---------- accès d'un athlète : coaché ou public, crédits, mot de passe ----------
  function manage(a) {
    const sh = $('sheet');
    const save = async patch => { const { data, error } = await S.sb.from('profiles').update(patch).eq('id', a.id).select().single(); if (error) return err(error); Object.assign(a, data); draw(); };
    const draw = () => {
      const open = a.unlocked_until && new Date(a.unlocked_until) > new Date();
      $('sheetBody').innerHTML = `<div class="row between"><div><h4>Athlète</h4><h2>${esc(fullName(a))}</h2><div class="tiny">${esc(a.email)}</div></div><button class="btn sm ghost" id="mClose">Fermer</button></div>
        <div><h4>Accès</h4><div class="seg"><button data-plan="coached" class="${a.plan === 'coached' ? 'on' : ''}">Coaché · inclus</button><button data-plan="public" class="${a.plan === 'coached' ? '' : 'on'}">Public · à crédits</button></div>
          <p class="small muted" style="margin-top:8px">${a.plan === 'coached' ? 'Tests illimités, sans paiement.' : 'Chaque test demande un crédit. Un crédit ouvre 14 jours pour déposer et corriger les fichiers.'}</p></div>
        ${a.plan === 'coached' ? '' : `<div><h4>Crédits de test</h4><div class="row"><button class="btn sm" id="cMinus" ${a.credits > 0 ? '' : 'disabled'}>Retirer 1</button><strong class="num" style="font-size:1.4rem;min-width:28px;text-align:center">${a.credits || 0}</strong><button class="btn sm primary" id="cPlus">Ajouter 1 crédit</button></div>
          <p class="tiny">${open ? `Un test est ouvert jusqu'au ${fmtDate(a.unlocked_until)}. ` : ''}À ajouter à la main après un paiement reçu, tant que le paiement automatique n'est pas branché.</p></div>`}
        <div><h4>Compte</h4><dl class="kv"><dt>Inscription</dt><dd>${fmtDate(a.created_at)}</dd><dt>Accord données de santé</dt><dd>${a.health_consent_at ? 'donné le ' + fmtDate(a.health_consent_at) : 'pas encore donné'}</dd></dl>
          <div class="row" style="margin-top:10px"><button class="btn sm" id="mReset">Envoyer un lien pour changer de mot de passe</button></div></div>`;
      $('mClose').addEventListener('click', () => sh.close());
      $('sheetBody').querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => { if ((a.plan === 'coached') !== (b.dataset.plan === 'coached')) save({ plan: b.dataset.plan }); }));
      if ($('cPlus')) $('cPlus').addEventListener('click', () => save({ credits: (a.credits || 0) + 1 }));
      if ($('cMinus')) $('cMinus').addEventListener('click', () => save({ credits: Math.max(0, (a.credits || 0) - 1) }));
      $('mReset').addEventListener('click', async () => { const { error } = await S.sb.auth.resetPasswordForEmail(a.email, { redirectTo: window.MC.redirectUrl() }); if (error) return err(error); toast(`Lien envoyé à ${a.email}`); });
    };
    draw(); sh.showModal();
    sh.addEventListener('close', () => { if (location.hash === '#athletes' || !location.hash) window.MC.route(); }, { once: true });
  }

  // ---------- athlètes ----------
  S.views.athletes = async v => {
    v.innerHTML = '<div class="head"><div><div class="eyebrow">Coach</div><h1>Athlètes</h1></div></div><div class="card"><p class="muted">Chargement…</p></div>';
    const [p, t, r, pl, q, iv] = await Promise.all([
      S.sb.from('profiles').select('*').eq('role', 'athlete').order('last_name'),
      S.sb.from('tests').select('athlete_id,test_date,summary').order('test_date'),
      S.sb.from('races').select('athlete_id,name,race_date,priority').gte('race_date', today()).order('race_date'),
      S.sb.from('plans').select('athlete_id,phases,goal,peak_date,updated_at').order('updated_at'),
      S.sb.from('planned_workouts').select('id,athlete_id,workout_date,title,status').eq('status', 'queued').order('workout_date'),
      S.sb.from('invites').select('code,created_at').eq('active', true).order('created_at', { ascending: false }).limit(1)
    ]);
    for (const x of [p, t, r, pl, q, iv]) if (x.error) throw x.error;
    const code = iv.data && iv.data[0] ? iv.data[0].code : null;
    const last = {}, cnt = {}, race = {}, plan = {};
    t.data.forEach(x => { last[x.athlete_id] = x; cnt[x.athlete_id] = (cnt[x.athlete_id] || 0) + 1; });
    r.data.forEach(x => { if (!race[x.athlete_id]) race[x.athlete_id] = x; });
    pl.data.forEach(x => { plan[x.athlete_id] = x; });
    const soon = r.data.filter(x => daysTo(x.race_date) <= 56);
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Coach</div><h1>Athlètes</h1></div><button class="btn sm primary" id="links">Liens d'inscription</button></div>
      ${q.data.length ? `<div class="card"><header><h3>File d'envoi vers Intervals.icu</h3><span class="pill warn">${q.data.length} en attente</span></header><p class="small muted">Ces séances attendent d'être posées dans le calendrier Intervals.icu. Demande à Claude « envoie la file MetaCyclist dans Intervals », ou copie-les une à une depuis l'onglet Séances de l'athlète.</p></div>` : ''}
      ${soon.length ? `<div class="card"><header><h3>Courses dans les 8 prochaines semaines</h3><span class="tiny">échauffement de course : séance « Échauffement avant course » dans l'onglet Séances</span></header><div class="tablewrap"><table><tbody>${soon.map(x => { const a = p.data.find(y => y.id === x.athlete_id); const j = daysTo(x.race_date); return `<tr><td class="num"><span class="pill ${j <= 7 ? 'bad' : j <= 21 ? 'warn' : ''}">J-${j}</span></td><td class="num">${fmtDate(x.race_date)}</td><td><strong>${esc(x.name)}</strong> <span class="pill ${x.priority === 'A' ? 'gly' : ''}">${esc(x.priority)}</span></td><td>${a ? esc(fullName(a)) : ''}</td><td class="small muted">${j <= 2 ? 'Activation la veille, échauffement le jour J' : j <= 14 ? 'Affûtage : volume réduit, intensité gardée' : j <= 28 ? 'Dernier bloc spécifique' : ''}</td></tr>`; }).join('')}</tbody></table></div></div>` : ''}
      <div class="card"><div class="tablewrap"><table><thead><tr><th>Athlète</th><th>Dernier test</th><th class="num">VLamax</th><th class="num">VO2max</th><th class="num">SL2</th><th class="num">PMA</th><th>Prochaine course</th><th>Phase</th><th>Accès</th><th></th></tr></thead><tbody>
      ${p.data.map(a => { const l = last[a.id], s = l && l.summary || {}, rc = race[a.id], ph = plan[a.id] ? E.currentPhase(plan[a.id], today()) : null; return `<tr class="click" data-a="${a.id}"><td><strong>${esc(fullName(a))}</strong><div class="tiny">${esc(a.email)}</div></td><td>${l ? fmtDate(l.test_date) + ` <span class="tiny">(${cnt[a.id]})</span>` : '<span class="muted">aucun</span>'}</td><td class="num">${s.vlamax != null ? fmt(s.vlamax, 2) : '–'}</td><td class="num">${fmt(s.vo2max)}</td><td class="num">${fmt(s.sl2)}</td><td class="num">${fmt(s.pma)}</td><td>${rc ? `${esc(rc.name)} <span class="tiny">J-${daysTo(rc.race_date)}</span>` : '<span class="muted">–</span>'}</td><td>${ph ? `<span class="pill aero">${esc(ph.name)}</span><div class="tiny">jusqu'au ${fmtDate(ph.end)}</div>` : '<span class="muted">–</span>'}</td><td>${a.plan === 'coached' ? '<span class="pill ok">Coaché</span>' : `<span class="pill">Public</span><div class="tiny">${a.credits > 0 ? a.credits + ' crédit' + (a.credits > 1 ? 's' : '') : a.unlocked_until && new Date(a.unlocked_until) > new Date() ? 'test ouvert' : 'aucun crédit'}</div>`}</td><td><button class="btn sm" data-manage="${a.id}">Gérer</button></td></tr>`; }).join('') || '<tr><td colspan="10" class="muted">Aucun athlète inscrit. Envoie le lien d\'inscription à tes coachés.</td></tr>'}
      </tbody></table></div></div>`;
    $('links').addEventListener('click', () => links(code));
    v.querySelectorAll('[data-manage]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); manage(p.data.find(a => a.id === b.dataset.manage)); }));
    v.querySelectorAll('tr[data-a]').forEach(tr => tr.addEventListener('click', async () => { S.subject = p.data.find(a => a.id === tr.dataset.a); C.plan = null; C.draft = null; try { await window.MC.loadSubjectData(); } catch (e) { return err(e); } location.hash = '#resultats'; }));
  };

  // ---------- bibliothèque ----------
  S.views.bibliotheque = async v => {
    const lib = await library(), fams = [...new Set(lib.map(w => w.family))];
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Coach · invisible pour les athlètes</div><h1>Bibliothèque de séances</h1></div></div>
      <p class="lead">Chaque séance a plusieurs niveaux : on progresse d'un niveau quand le précédent est validé. Les flèches indiquent l'effet attendu sur chaque paramètre. Les watts se calculent dans l'onglet Séances d'un athlète.</p>
      ${fams.map(f => `<h2>${esc(f)}</h2><div class="grid">${lib.filter(w => w.family === f).map(w => `<div class="card"><header><h3>${esc(w.name)}</h3></header>${fxChips(w)}<p class="small">${esc(w.why)}</p><p class="small muted">${esc(w.cues || '')}</p><div class="levels">${w.levels.map((l, i) => `<button disabled><span class="tiny">Niveau ${i + 1}</span><strong>${esc(l.label)}</strong></button>`).join('')}</div></div>`).join('')}</div>`).join('')}
      <div class="card"><h3>Comment le corps répond</h3><ul class="notes">
        <li><strong>VO2max.</strong> Le stimulus est le temps passé au-dessus de 90 % de VO2max. Progression type : 30/30 (facile à encaisser), puis 1 min, 2 min, puis intervalles de 3 à 5 min, qui cumulent le plus de temps utile. Deux séances par semaine suffisent, sur des blocs de 3 à 6 semaines.</li>
        <li><strong>Baisser la VLamax.</strong> Volume sous SL1, sweet spot et seuil, surtout à basse cadence, parfois avec peu de glucides. On retire les sprints et les efforts de moins d'une minute. Effet visible en 6 à 8 semaines.</li>
        <li><strong>Monter la VLamax.</strong> Sprints maximaux à récupération complète, efforts de 30 s à 1 min, musculation lourde, glucides hauts. Rapide à obtenir (3 à 4 semaines), rapide à perdre.</li>
        <li><strong>Seuil.</strong> Monte par les deux leviers ci-dessus. Le travail au seuil et les over-under allongent surtout le temps de maintien.</li>
        <li><strong>FatMax.</strong> Suit le volume d'endurance et la baisse de la VLamax.</li>
        <li><strong>Charge.</strong> Trois semaines de montée, une allégée. Ne pas augmenter la charge hebdomadaire de plus de 10 % environ. Jamais deux leviers opposés dans le même bloc (baisser la VLamax et faire des sprints).</li></ul></div>`;
  };

  // ---------- séances d'un athlète ----------
  S.views.seances = async v => {
    if (!S.subject) { location.hash = '#athletes'; return; }
    const r = window.MC.lastResult(), lib = await library();
    if (!r) { v.innerHTML = `<div class="head"><h1>Séances</h1></div><div class="card empty"><p>Cet athlète n'a pas encore de test : impossible de calculer ses watts.</p></div>`; return; }
    if (!C.sel.lib || !lib.find(w => w.id === C.sel.lib)) C.sel = { lib: 'pma-long', level: 0 };
    const a = E.anchors(r), w = lib.find(x => x.id === C.sel.lib); if (C.sel.level >= w.levels.length) C.sel.level = 0;
    const lv = w.levels[C.sel.level], as = E.assess(lv, r), text = E.toIntervals(w, lv, a);
    const pw = await S.sb.from('planned_workouts').select('*').eq('athlete_id', S.subject.id).order('workout_date', { ascending: false }).limit(40); if (pw.error) throw pw.error;
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Coach · invisible pour l'athlète</div><h1>Séances de ${esc(S.subject.first_name || fullName(S.subject))}</h1></div><span class="tiny">Ancres : SL1 ${fmt(a.sl1)} · SL2 ${fmt(a.sl2)} · PMA ${fmt(a.pma)} · CP ${fmt(a.cp)} W · W' ${fmt(a.wprime / 1000, 1)} kJ<br>Lactate stable : 2 mmol/L à ${fmt(a.la2)} W · 3 mmol/L à ${fmt(a.la3)} W · 4 mmol/L à ${fmt(a.la4)} W</span></div>
      <div class="grid" style="grid-template-columns:minmax(260px,330px) 1fr">
        <div class="card"><div class="field"><label for="wSel">Séance</label><select id="wSel">${[...new Set(lib.map(x => x.family))].map(f => `<optgroup label="${esc(f)}">${lib.filter(x => x.family === f).map(x => `<option value="${x.id}" ${x.id === w.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>
          ${fxChips(w)}<p class="small">${esc(w.why)}</p><p class="small muted">${esc(w.cues || '')}</p>
          <h3>Progression</h3><div class="levels">${w.levels.map((l, i) => { const s = E.assess(l, r); return `<button data-l="${i}" class="${i === C.sel.level ? 'on' : ''}"><span class="tiny">Niveau ${i + 1} · <span class="score ${sc(s.score)}" style="min-width:0;height:auto;background:none">${s.score}/10</span></span><strong>${esc(l.label)}</strong></button>`; }).join('')}</div></div>
        <div class="card"><header><h2>${esc(w.name)} · ${esc(lv.label)}</h2><span class="pill ${as.cls}">${esc(as.verdict)}</span></header>
          <div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
            <div class="tile c-gly" style="cursor:default"><span class="label">Difficulté</span><span class="value">${as.score}<small>/10</small></span></div>
            <div class="tile c-la" style="cursor:default"><span class="label">Réserve W' min.</span><span class="value">${fmt(Math.max(0, as.minFrac) * 100)}<small>%</small></span></div>
            <div class="tile c-aero" style="cursor:default"><span class="label">Charge</span><span class="value">${fmt(as.tss)}<small>TSS</small></span><span class="hint">IF ${fmt(as.intensity, 2)} · ${fmt(as.kj)} kJ</span></div>
            <div class="tile c-ink" style="cursor:default"><span class="label">Durée</span><span class="value" style="font-size:1.5rem">${hm(as.duration)}</span><span class="hint">${as.tVo2 ? 'PMA ' + hm(as.tVo2) : as.tSeuil ? 'seuil ' + hm(as.tSeuil) : as.tAna ? 'sprint ' + as.tAna + ' s' : ''}</span></div></div>
          <div class="chart sm"><canvas id="chW"></canvas></div>
          <p class="tiny">Courbe : réserve anaérobie W' au fil de la séance (modèle de Skiba), calculée avec la CP et le W' du dernier test. Sous 20 %, la séance est à la limite ; à 0 %, elle dépasse ce que le profil actuel permet. Le modèle est prudent sur les intermittents très courts.</p>
          <pre class="wk" id="wkText">${esc(text)}</pre>
          <div class="row"><button class="btn" id="cp">Copier pour Intervals.icu</button><div class="field" style="flex-direction:row;align-items:center"><label for="wDate" class="tiny">Date</label><input id="wDate" type="date" value="${today()}" style="width:auto"></div><button class="btn primary" id="queue">Mettre en file d'envoi</button></div></div>
      </div>
      <div class="card"><header><h3>Séances préparées</h3><span class="tiny">en file : à poser dans Intervals.icu · envoyée : déjà dans le calendrier</span></header><div class="tablewrap"><table><thead><tr><th>Date</th><th>Séance</th><th class="num">Difficulté</th><th class="num">TSS</th><th>État</th><th></th></tr></thead><tbody>
        ${pw.data.map(x => `<tr><td class="num">${dayName(x.workout_date)} ${fmtDate(x.workout_date)}</td><td>${esc(x.title)}</td><td class="num">${x.metrics && x.metrics.score ? x.metrics.score + '/10' : '–'}</td><td class="num">${fmt(x.metrics && x.metrics.tss)}</td><td><span class="pill ${x.status === 'sent' ? 'ok' : x.status === 'queued' ? 'warn' : ''}">${x.status === 'sent' ? 'envoyée' : x.status === 'queued' ? 'en file' : 'brouillon'}</span></td><td class="row"><button class="btn sm" data-cp="${x.id}">Copier</button>${x.status !== 'sent' ? `<button class="btn sm" data-sent="${x.id}">Marquer envoyée</button>` : ''}<button class="btn sm danger" data-rm="${x.id}">Retirer</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Aucune séance préparée.</td></tr>'}</tbody></table></div></div>`;
    $('wSel').addEventListener('change', () => { C.sel = { lib: $('wSel').value, level: 0 }; window.MC.route(); });
    v.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { C.sel.level = +b.dataset.l; window.MC.route(); }));
    $('cp').addEventListener('click', () => copy(text, 'Séance copiée'));
    $('queue').addEventListener('click', async () => { const { error } = await S.sb.from('planned_workouts').insert(row(w, C.sel.level, $('wDate').value, r, null)); if (error) return err(error); toast('Séance mise en file'); window.MC.route(); });
    v.querySelectorAll('[data-cp]').forEach(b => b.addEventListener('click', () => copy(pw.data.find(x => x.id === b.dataset.cp).intervals_text, 'Séance copiée')));
    v.querySelectorAll('[data-sent]').forEach(b => b.addEventListener('click', async () => { const { error } = await S.sb.from('planned_workouts').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', b.dataset.sent); if (error) return err(error); window.MC.route(); }));
    v.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', async () => { const { error } = await S.sb.from('planned_workouts').delete().eq('id', b.dataset.rm); if (error) return err(error); window.MC.route(); }));
    const o = opts('', ''); o.scales.x.type = 'linear'; o.scales.x.ticks.callback = x => Math.round(x / 60) + ' min'; o.scales.y.min = 0; o.scales.y.max = 100; o.scales.y2 = { position: 'right', grid: { display: false }, ticks: { color: css('--ink-3') }, min: 0 };
    chart('chW', { type: 'line', data: { datasets: [{ label: "Réserve W' (%)", data: as.trace.map(p => ({ x: p.t, y: Math.max(0, p.bal * 100) })), borderColor: css('--la'), backgroundColor: css('--la') + '22', fill: true, pointRadius: 0 }, { label: 'Puissance (W)', data: as.trace.map(p => ({ x: p.t, y: Math.round(p.p) })), borderColor: css('--ink-3'), pointRadius: 0, stepped: true, borderWidth: 1, yAxisID: 'y2' }] }, options: o });
  };
  function row(w, level, date, r, planId) {
    const lv = w.levels[level], as = E.assess(lv, r);
    return { athlete_id: S.subject.id, plan_id: planId, workout_date: date, title: `${w.name}, ${lv.label}`, library_id: w.id, level, intervals_text: E.toIntervals(w, lv, E.anchors(r)), metrics: { score: as.score, tss: Math.round(as.tss), if: +as.intensity.toFixed(2), minFrac: +as.minFrac.toFixed(2), duration: as.duration }, status: 'queued' };
  }

  // ---------- plan ----------
  S.views.plan = async v => {
    if (!S.subject) { location.hash = '#athletes'; return; }
    const r = window.MC.lastResult(), lib = await library(), d = window.MC.disc();
    if (!C.plan && !C.draft) { const q = await S.sb.from('plans').select('*').eq('athlete_id', S.subject.id).order('updated_at', { ascending: false }).limit(1); if (q.error) throw q.error; C.plan = q.data[0] || null; }
    const raceA = S.races.find(x => x.race_date >= today() && x.priority === 'A') || window.MC.nextRace();
    const sugg = !r || !r.vlamaxEstimated ? 'vo2' : r.vlamax > d.hi ? 'vla_down' : r.vlamax < d.lo ? 'vla_up' : 'vo2';
    const cur = C.draft || (C.plan ? { goal: C.plan.goal, goalName: E.GOALS[C.plan.goal] ? E.GOALS[C.plan.goal].name : C.plan.goal, start: C.plan.start_date, peak: C.plan.peak_date, phases: C.plan.phases, weeks: C.plan.weeks } : null);
    const st = (C.plan && C.plan.settings) || {};
    v.innerHTML = `<div class="head"><div><div class="eyebrow">Coach · invisible pour l'athlète</div><h1>Plan de ${esc(S.subject.first_name || fullName(S.subject))}</h1></div></div>
      <div class="card"><header><h3>Construire un bloc</h3>${r && r.vlamaxEstimated ? `<span class="tiny">VLamax ${fmt(r.vlamax, 2)} pour une cible de ${d.lo.toFixed(2)} à ${d.hi.toFixed(2)} : levier conseillé « ${esc(E.GOALS[sugg].name)} »</span>` : ''}</header>
        <div class="form"><div class="field"><label for="gGoal">Objectif du bloc</label><select id="gGoal">${Object.entries(E.GOALS).map(([k, g]) => `<option value="${k}" ${k === (cur ? cur.goal : sugg) ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="gStart">Début</label><input id="gStart" type="date" value="${cur ? cur.start : E.monday(today())}"></div>
          <div class="field"><label for="gPeak">Pic de forme</label><input id="gPeak" type="date" value="${cur ? cur.peak : raceA ? raceA.race_date : E.addDays(today(), 84)}">${raceA ? `<span class="unit">${esc(raceA.name)} le ${fmtDate(raceA.race_date)}</span>` : ''}</div>
          <div class="field"><label for="gHard">Séances clés par semaine</label><select id="gHard">${[1, 2, 3].map(n => `<option ${n === (st.hard || 2) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="field"><label for="gHours">Heures par semaine</label><input id="gHours" type="number" inputmode="numeric" min="4" max="25" value="${st.hours || 9}"></div></div>
        <div class="row"><button class="btn primary" id="gen">Générer le plan</button>${C.draft ? '<button class="btn" id="savePlan">Enregistrer ce plan</button>' : ''}${C.draft ? '<span class="pill warn">non enregistré</span>' : C.plan ? `<span class="tiny">enregistré le ${fmtDate(C.plan.updated_at)}</span>` : ''}</div></div>
      <div id="planBody"></div>`;
    $('gen').addEventListener('click', () => {
      const o = { goal: $('gGoal').value, start: $('gStart').value, peak: $('gPeak').value, hard: +$('gHard').value, hours: +$('gHours').value };
      if (!o.start || !o.peak || o.peak <= o.start) { toast('Le pic de forme doit être après le début'); return; }
      C.draft = E.buildPlan(o, lib); C.draft.settings = { hard: o.hard, hours: o.hours }; window.MC.route();
    });
    const sp = $('savePlan'); if (sp) sp.addEventListener('click', async () => {
      const p = C.draft, rowP = { athlete_id: S.subject.id, goal: p.goal, start_date: p.start, peak_date: p.peak, settings: p.settings || {}, phases: p.phases, weeks: p.weeks, updated_at: new Date().toISOString() };
      const q = C.plan ? await S.sb.from('plans').update(rowP).eq('id', C.plan.id).select().single() : await S.sb.from('plans').insert(rowP).select().single();
      if (q.error) return err(q.error); C.plan = q.data; C.draft = null; toast('Plan enregistré'); window.MC.route();
    });
    if (!cur) { $('planBody').innerHTML = '<div class="card empty"><p>Choisis l\'objectif et la date du pic de forme, puis génère le plan. Tu pourras le régénérer autant de fois que nécessaire avant de l\'enregistrer.</p></div>'; return; }
    const total = cur.phases.reduce((s, p) => s + p.weeks, 0), now = E.currentPhase(cur, today()), byId = {}; lib.forEach(w => { byId[w.id] = w; });
    let peakTss = 0;
    const weeksHtml = cur.weeks.map((wk, wi) => {
      let tss = 0, secs = 0;
      const rows = wk.sessions.map((s, si) => { const w = byId[s.lib], as = r && w ? E.assess(w.levels[s.level], r) : null; if (as) { tss += as.tss; secs += as.duration; } return `<div class="sess"><span class="num muted">${dayName(s.date)} ${s.date.slice(8)}/${s.date.slice(5, 7)}</span><span>${esc(s.title)} <span class="tiny">${esc(s.role)}</span></span><span class="row">${as ? `<span class="score ${sc(as.score)}">${as.score}</span><span class="tiny num">${fmt(as.tss)} TSS</span>` : ''}<button class="btn sm" data-open="${wi}:${si}">Ouvrir</button></span></div>`; }).join('');
      peakTss = Math.max(peakTss, tss);
      const isNow = today() >= wk.start && today() <= E.addDays(wk.start, 6);
      return `<div class="week"><header><span><strong>Semaine ${wk.n}</strong> <span class="tiny">du ${fmtDate(wk.start)}</span> <span class="pill ${wk.phase === 'taper' ? 'bad' : wk.phase === 'spec' ? 'gly' : wk.phase === 'dev' ? 'aero' : ''}">${esc(wk.phaseName)}</span>${wk.recovery ? ' <span class="pill ok">allégée</span>' : ''}${isNow ? ' <span class="pill warn">cette semaine</span>' : ''}</span><span class="row"><span class="tiny num">${r ? fmt(tss) + ' TSS · ' + hm(secs) : ''}</span>${r ? `<button class="btn sm" data-qw="${wi}">Mettre la semaine en file</button>` : ''}</span></header>${rows}</div>`;
    }).join('');
    $('planBody').innerHTML = `<div class="card"><header><h3>${esc(cur.goalName || '')}</h3><span class="tiny">du ${fmtDate(cur.start)} au ${fmtDate(cur.peak)} · ${total} semaines</span></header>
        <div class="phasebar">${cur.phases.map(p => `<div class="ph-${p.id}" style="flex:${p.weeks}" title="${esc(p.name)}">${esc(p.name)}<br>${p.weeks} sem.</div>`).join('')}</div>
        ${now ? `<div class="note ok">Phase en cours : <strong>${esc(now.name)}</strong>, jusqu'au ${fmtDate(now.end)}. ${esc(now.desc)}</div>` : `<div class="note">${today() < cur.start ? 'Le plan commence le ' + fmtDate(cur.start) + '.' : 'Ce plan est terminé.'}</div>`}
        <dl class="kv">${cur.phases.map(p => `<dt>${esc(p.name)}</dt><dd>${fmtDate(p.start)} au ${fmtDate(p.end)}. ${esc(p.desc)}</dd>`).join('')}</dl>
        ${!r ? '<div class="note warn">Pas de test : les watts et la difficulté seront calculés quand l\'athlète aura fait son test.</div>' : ''}</div>
      <div style="display:flex;flex-direction:column;gap:10px">${weeksHtml}</div>`;
    v.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { const [wi, si] = b.dataset.open.split(':').map(Number), s = cur.weeks[wi].sessions[si]; C.sel = { lib: s.lib, level: s.level }; location.hash = '#seances'; }));
    v.querySelectorAll('[data-qw]').forEach(b => b.addEventListener('click', async () => {
      const wk = cur.weeks[+b.dataset.qw], rows = wk.sessions.filter(s => byId[s.lib]).map(s => row(byId[s.lib], s.level, s.date, r, C.plan && !C.draft ? C.plan.id : null));
      const { error } = await S.sb.from('planned_workouts').insert(rows); if (error) return err(error); toast(`${rows.length} séances mises en file`); b.disabled = true; b.textContent = 'En file';
    }));
  };
})();
