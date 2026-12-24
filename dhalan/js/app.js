(function () {
  const D = Dhalan, KEY = 'dhalan.data', root = document.getElementById('app');
  const L = (en, ne) => D.lang === 'ne' ? ne : en;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const TABS = ['today', 'people', 'stock', 'cash', 'work', 'issues'];
  const NAMES = () => ({ today: L('Day', 'दिन'), people: L('People', 'हाजिरी'), stock: L('Materials', 'सामान'), cash: L('Cash', 'खर्च'), work: L('Work', 'काम'), issues: L('Problems', 'समस्या') });
  const ICON = {
    today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2.5-6 6-6s6 2 6 6M16 11l2 2 4-4',
    stock: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', cash: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', work: 'M4 6l2 2 3-3M4 16l2 2 3-3M12 7h8M12 17h8', issues: 'M12 3l10 18H2zM12 10v5M12 18v.1' };
  const TRADES = { mason: ['Mason', 'मिस्त्री'], helper: ['Helper', 'हेल्पर'], bar: ['Bar bender', 'डन्डी मिस्त्री'], carpenter: ['Carpenter', 'सिकर्मी'], plumber: ['Plumber', 'प्लम्बर'], electrician: ['Electrician', 'इलेक्ट्रिसियन'], other: ['Other', 'अन्य'] };
  const UNITS = { bag: ['bags', 'बोरा'], kg: ['kg', 'के.जी.'], tipper: ['tippers', 'टिपर'], cft: ['cu ft', 'क्यू.फिट'], pcs: ['pieces', 'थान'], ltr: ['litres', 'लिटर'] };
  const CATS = { wages: ['Wages', 'ज्याला'], material: ['Materials', 'सामान'], transport: ['Transport', 'ढुवानी'], food: ['Tea and food', 'चिया खाजा'], tools: ['Tools and hire', 'औजार र भाडा'], fees: ['Fees and permits', 'दस्तुर'], other: ['Other', 'अन्य'] };
  const PRI = { high: ['Urgent', 'जरुरी'], mid: ['This week', 'यही हप्ता'], low: ['Can wait', 'पर्खन मिल्छ'] };
  const tr = (map, k) => L(...(map[k] || map.other || [k, k]));

  let db = { v: 1, current: null, projects: [] }, broken = false;
  function valid(x) {
    const obj = o => o && typeof o === 'object' && !Array.isArray(o);
    return obj(x) && Array.isArray(x.projects) && x.projects.every(p => obj(p) && typeof p.id === 'string' && typeof p.name === 'string' && obj(p.att)
      && ['workers', 'mats', 'moves', 'cash', 'tasks', 'issues'].every(k => Array.isArray(p[k]) && p[k].every(o => obj(o) && typeof o.id === 'string' && /^[\w-]+$/.test(o.id))));
  }
  try { const raw = localStorage.getItem(KEY); if (raw) { const x = JSON.parse(raw); if (valid(x)) db = x; else broken = true; } } catch (e) { broken = true; }

  let date = D.today(), view = D.toBS(date), adding = false;
  const P = () => db.projects.find(p => p.id === db.current) || db.projects[0];
  const tab = () => TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800); };
  function save(msg) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); if (msg) toast(msg); }
    catch (e) { toast(L('Could not save. Browser storage is full or blocked.', 'सुरक्षित हुन सकेन। ब्राउजरको भण्डारण भरिएको वा बन्द छ।')); }
  }

  /* ---- sums ---- */
  const wage = (w, a) => a ? Math.round(w.wage * (a.s || 0) + (w.wage / 8) * (a.ot || 0)) : 0;
  const present = (p, d) => Object.values(p.att[d] || {}).filter(a => a.s > 0).length;
  const earned = (p, w) => sum(Object.values(p.att), day => wage(w, day[w.id]));
  const paid = (p, w) => sum(p.cash.filter(c => c.type === 'out' && c.wid === w.id), c => c.amt);
  const stock = (p, m) => sum(p.moves.filter(v => v.mid === m.id), v => v.type === 'in' ? v.qty : -v.qty);
  const late = t => t.pct < 100 && t.due < D.today();

  function report(p) {
    const out = [`${p.name}, ${D.fmt(date)}`, ''];
    const n = present(p, date), att = p.att[date] || {};
    if (n) {
      const by = {}; p.workers.forEach(w => { if (att[w.id]?.s > 0) by[w.trade] = (by[w.trade] || 0) + 1; });
      out.push(`${L('People', 'जनशक्ति')}: ${D.num(n)} (${Object.entries(by).map(([k, v]) => `${tr(TRADES, k)} ${D.num(v)}`).join(', ')})`);
    }
    p.moves.filter(v => v.date === date).forEach(v => {
      const m = p.mats.find(x => x.id === v.mid); if (m) out.push(`${v.type === 'in' ? L('Received', 'आयो') : L('Used', 'खपत')}: ${m.name} ${D.group(v.qty)} ${tr(UNITS, m.unit)}`);
    });
    const spent = sum(p.cash.filter(c => c.date === date && c.type === 'out'), c => c.amt);
    if (spent) out.push(`${L('Spent', 'खर्च')}: ${D.money(spent)}`);
    if (date === D.today()) p.tasks.filter(t => t.pct > 0 && t.pct < 100).forEach(t => out.push(`${L('Work', 'काम')}: ${t.name}, ${D.num(t.pct)}%`));
    p.issues.filter(i => i.date <= date && (!i.done || i.done > date)).forEach(i => out.push(`${L('Problem', 'समस्या')}: ${i.title} (${tr(PRI, i.pri)})`));
    return out.length > 2 ? out.join('\n') : '';
  }

  /* ---- views ---- */
  const opts = (map, sel) => Object.keys(map).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${tr(map, k)}</option>`).join('');
  const field = (label, html, cls = '') => `<label class="${cls}">${label}${html}</label>`;
  const inp = (name, a = '') => `<input name="${name}" required maxlength="80" autocomplete="off" ${a}>`;
  const numIn = (name, a = '') => `<input name="${name}" type="number" inputmode="decimal" min="0.01" max="999999999" step="any" required ${a}>`;
  const del = (list, id, what) => `<button class="b x" data-act="del" data-list="${list}" data-id="${id}" aria-label="${L('Delete', 'मेटाउनुहोस्')}: ${esc(what)}">${L('Delete', 'मेटाउनुहोस्')}</button>`;
  const empty = t => `<p class="empty">${t}</p>`;
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;

  const V = {
    today(p) {
      const n = D.len(view.y, view.m), first = D.weekday(D.toAD(view.y, view.m, 1)), t = D.today();
      const cells = '<div class="no"></div>'.repeat(first) + Array.from({ length: n }, (_, i) => {
        const iso = D.toAD(view.y, view.m, i + 1), k = present(p, iso);
        return `<button data-act="day" data-iso="${iso}" class="${D.weekday(iso) === 6 ? 'sat ' : ''}${iso === t ? 'now' : ''}" aria-pressed="${iso === date}" ${iso > t ? 'disabled' : ''} aria-label="${D.fmt(iso)}${k ? `, ${D.num(k)} ${L('people', 'जना')}` : ''}"><b>${D.num(i + 1)}</b><span>${k ? D.num(k) + L(' ppl', ' जना') : ''}</span></button>`;
      }).join('') + '<div class="no"></div>'.repeat((7 - (first + n) % 7) % 7);
      const r = report(p), low = p.mats.filter(m => stock(p, m) <= m.low), lt = p.tasks.filter(late);
      return `<div class="two"><section class="calwrap"><div class="mon"><h2>${D.MONTHS[D.lang][view.m]} ${D.num(view.y)}</h2>
        <button class="b" data-act="month" data-n="-1" aria-label="${L('Previous month', 'अघिल्लो महिना')}">${arrow(-1)}</button><button class="b" data-act="month" data-n="1" aria-label="${L('Next month', 'अर्को महिना')}">${arrow(1)}</button></div>
        <div class="cal">${D.DAYS[D.lang].map((x, i) => `<div class="${i === 6 ? 'sat' : ''}">${x}</div>`).join('')}${cells}</div></section>
        <section><h2>${L('Report for the day', 'दिनको रिपोर्ट')}</h2>${r ? `<div class="rep">${esc(r)}</div><div class="row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(r)}">${L('Send on WhatsApp', 'ह्वाट्सएपमा पठाउनुहोस्')}</a><button class="b" data-act="copy">${L('Copy', 'कपी')}</button><button class="b" data-act="print">${L('Print', 'प्रिन्ट')}</button></div>`
          : empty(L('Nothing written for this day yet. Start with attendance and the report fills itself in.', 'यो दिन केही लेखिएको छैन। हाजिरीबाट सुरु गर्नुहोस्, रिपोर्ट आफैं भरिन्छ।')) + `<a class="btn" href="#people">${L('Take attendance', 'हाजिरी लिनुहोस्')}</a>`}
        ${low.length || lt.length ? `<h2>${L('Needs attention', 'ध्यान दिनुपर्ने')}</h2><ul>${low.map(m => `<li>${esc(m.name)}: ${D.group(stock(p, m))} ${tr(UNITS, m.unit)} ${L('left', 'बाँकी')}</li>`).join('')}${lt.map(x => `<li>${esc(x.name)}: ${L('was due', 'म्याद')} ${D.fmt(x.due, false)}</li>`).join('')}</ul>` : ''}</section></div>
        <h2>${L('Keep a copy', 'प्रतिलिपि राख्नुहोस्')}</h2><p>${L('Everything is stored only on this device.', 'सबै विवरण यही उपकरणमा मात्र छ।')}</p>
        <div class="row"><button class="b" data-act="backup">${L('Save backup file', 'ब्याकअप फाइल राख्नुहोस्')}</button><button class="b" data-act="restore">${L('Restore from backup', 'ब्याकअपबाट ल्याउनुहोस्')}</button><button class="b x" data-act="delsite">${L('Delete this site', 'यो साइट मेटाउनुहोस्')}</button></div>`;
    },
    people(p) {
      const a = p.att[date] || {}, fut = date > D.today();
      return `<p class="sum"><span>${L('Present', 'हाजिर')}<b>${D.num(present(p, date))} / ${D.num(p.workers.length)}</b></span><span>${L('Wages for the day', 'दिनको ज्याला')}<b>${D.money(sum(p.workers, w => wage(w, a[w.id])))}</b></span><span>${L('Owed in total', 'जम्मा तिर्न बाँकी')}<b>${D.money(sum(p.workers, w => earned(p, w) - paid(p, w)))}</b></span></p>
      ${p.workers.length ? `<table class="stack"><thead><tr><th>${L('Name', 'नाम')}</th><th>${L('Attendance', 'हाजिरी')}</th><th>${L('Overtime (h)', 'ओभरटाइम (घण्टा)')}</th><th class="r">${L('Owed', 'बाँकी')}</th><th></th></tr></thead><tbody>${p.workers.map(w => {
        const x = a[w.id]; return `<tr><td><b>${esc(w.name)}</b><small>${tr(TRADES, w.trade)}, ${D.money(w.wage)} ${L('a day', 'प्रतिदिन')}</small></td><td><span class="pick" role="group" aria-label="${esc(w.name)}">${[[1, L('Full', 'पूरा')], [.5, L('Half', 'आधा')], [0, L('Absent', 'गयल')]].map(([v, t]) => `<button data-act="att" data-id="${w.id}" data-v="${v}" ${fut ? 'disabled' : ''} aria-pressed="${x?.s === v}">${t}</button>`).join('')}</span></td><td data-l="${L('OT', 'ओ.टी.')}"><input class="ot" type="number" min="0" max="16" step="0.5" inputmode="decimal" data-ot="${w.id}" value="${Number(x?.ot) || ''}" ${x?.s > 0 ? '' : 'disabled'} aria-label="${L('Overtime hours', 'ओभरटाइम घण्टा')}: ${esc(w.name)}"></td><td class="r" data-l="${L('Owed', 'बाँकी')}">${D.money(earned(p, w) - paid(p, w))}</td><td>${del('workers', w.id, w.name)}</td></tr>`; }).join('')}</tbody></table>
        <div class="row"><button class="b" data-act="csvatt">${L('Download attendance (CSV)', 'हाजिरी डाउनलोड (CSV)')}</button></div>`
        : empty(L('Add the people who work here. After that, attendance takes one press each.', 'यहाँ काम गर्ने मानिस थप्नुहोस्। त्यसपछि एक थिचाइमा हाजिरी लाग्छ।'))}
      <h2>${L('Add a person', 'मानिस थप्नुहोस्')}</h2><form data-form="worker">${field(L('Name', 'नाम'), inp('name'))}${field(L('Trade', 'सीप'), `<select name="trade">${opts(TRADES)}</select>`)}${field(L('Daily wage', 'दैनिक ज्याला'), numIn('wage'), 's')}<button class="b go">${L('Add', 'थप्नुहोस्')}</button></form>`;
    },
    stock(p) {
      const mv = p.moves.filter(v => v.date === date);
      return `${p.mats.length ? `<form data-form="move">${field(L('Material', 'सामान'), `<select name="mid">${p.mats.map(m => `<option value="${m.id}">${esc(m.name)} (${tr(UNITS, m.unit)})</option>`).join('')}</select>`)}${field(L('What happened', 'के भयो'), `<select name="type"><option value="out">${L('Used', 'खपत')}</option><option value="in">${L('Received', 'आयो')}</option></select>`, 's')}${field(L('Quantity', 'परिमाण'), numIn('qty'), 's')}${field(L('Supplier or note', 'पसल वा टिपोट'), '<input name="note" maxlength="80">')}<button class="b go">${L('Save', 'सुरक्षित')}</button></form>
      <h2>${L('On site now', 'अहिले साइटमा')}</h2><table class="stack"><thead><tr><th>${L('Material', 'सामान')}</th><th class="r">${L('Received', 'आयो')}</th><th class="r">${L('Used', 'खपत')}</th><th class="r">${L('Left', 'बाँकी')}</th><th></th></tr></thead><tbody>${p.mats.map(m => {
        const s = stock(p, m), i = sum(p.moves.filter(v => v.mid === m.id && v.type === 'in'), v => v.qty), lo = s <= m.low;
        return `<tr><td><b>${esc(m.name)}</b><small>${tr(UNITS, m.unit)}${lo ? `, <span class="bad tag">${L('order more', 'मगाउनुहोस्')}</span>` : ''}</small></td><td class="r" data-l="${L('Received', 'आयो')}">${D.group(i)}</td><td class="r" data-l="${L('Used', 'खपत')}">${D.group(i - s)}</td><td class="r${lo ? ' bad' : ''}" data-l="${L('Left', 'बाँकी')}"><b>${D.group(s)}</b></td><td>${del('mats', m.id, m.name)}</td></tr>`; }).join('')}</tbody></table>
      <h2>${L('Entries for this day', 'यो दिनका प्रविष्टि')}</h2>${mv.length ? `<table class="stack"><tbody>${mv.map(v => { const m = p.mats.find(x => x.id === v.mid); return `<tr><td>${v.type === 'in' ? L('Received', 'आयो') : L('Used', 'खपत')}: ${esc(m?.name)}<small>${esc(v.note)}</small></td><td class="r">${D.group(v.qty)} ${tr(UNITS, m?.unit)}</td><td class="r">${del('moves', v.id, m?.name)}</td></tr>`; }).join('')}</tbody></table>` : empty(L('No deliveries or use written for this day.', 'यो दिन सामान आएको वा खपत भएको लेखिएको छैन।'))}`
        : empty(L('Name the materials you want to count, such as cement or rebar. Then record what comes in and what gets used.', 'गन्नुपर्ने सामान थप्नुहोस्, जस्तै सिमेन्ट वा डन्डी। त्यसपछि आएको र खपत भएको लेख्नुहोस्।'))}
      <h2>${L('Add a material', 'सामान थप्नुहोस्')}</h2><form data-form="mat">${field(L('Name', 'नाम'), inp('name'))}${field(L('Unit', 'एकाइ'), `<select name="unit">${opts(UNITS)}</select>`, 's')}${field(L('Warn me at', 'यति रहे सम्झाउने'), '<input name="low" type="number" min="0" step="any" value="0" required>', 's')}<button class="b go">${L('Add', 'थप्नुहोस्')}</button></form>`;
    },
    cash(p) {
      const inn = sum(p.cash.filter(c => c.type === 'in'), c => c.amt), outs = p.cash.filter(c => c.type === 'out'), out = sum(outs, c => c.amt);
      const list = p.cash.filter(c => c.date === date), pct = p.budget ? out / p.budget * 100 : 0, by = {};
      outs.forEach(c => by[c.cat] = (by[c.cat] || 0) + c.amt);
      return `<p class="sum"><span>${L('Received', 'आएको')}<b>${D.money(inn)}</b></span><span>${L('Spent', 'खर्च')}<b>${D.money(out)}</b></span><span class="${inn < out ? 'bad' : ''}">${L('In hand', 'हातमा')}<b>${D.money(inn - out)}</b></span></p>
      ${p.budget ? `<p>${L(`${D.num(Math.round(pct))}% of the ${D.money(p.budget)} budget is spent.`, `${D.money(p.budget)} बजेटको ${D.num(Math.round(pct))}% खर्च भयो।`)}</p><div class="meter${pct > 100 ? ' over' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div>` : ''}
      <form data-form="cash">${field(L('Type', 'किसिम'), `<select name="type"><option value="out">${L('Spent', 'खर्च')}</option><option value="in">${L('Received', 'आएको')}</option></select>`, 's')}${field(L('Amount', 'रकम'), numIn('amt'), 's')}${field(L('Heading', 'शीर्षक'), `<select name="cat">${opts(CATS, 'material')}</select>`)}${field(L('Paid to worker', 'कामदारलाई'), `<select name="wid"><option value="">${L('Not a worker', 'कामदार होइन')}</option>${p.workers.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select>`)}${field(L('Note', 'टिपोट'), '<input name="note" maxlength="80">')}<button class="b go">${L('Save', 'सुरक्षित')}</button></form>
      <div class="two"><section><h2>${L('This day', 'यो दिन')}</h2>${list.length ? `<table class="stack"><tbody>${list.map(c => `<tr><td>${c.type === 'in' ? L('Received', 'आएको') : tr(CATS, c.cat)}<small>${esc([p.workers.find(w => w.id === c.wid)?.name, c.note].filter(Boolean).join(', '))}</small></td><td class="r"><b>${c.type === 'in' ? '+ ' : ''}${D.money(c.amt)}</b></td><td class="r">${del('cash', c.id, D.money(c.amt))}</td></tr>`).join('')}</tbody></table>` : empty(L('No money in or out on this day.', 'यो दिन पैसाको कारोबार छैन।'))}</section>
      <section><h2>${L('Where it went', 'कहाँ खर्च भयो')}</h2>${out ? `<table><tbody>${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${tr(CATS, k)}</td><td class="r">${D.money(v)}</td></tr>`).join('')}</tbody></table><div class="row"><button class="b" data-act="csvcash">${L('Download cash book (CSV)', 'खर्च खाता डाउनलोड (CSV)')}</button></div>` : empty(L('Spending will be grouped here.', 'खर्च यहाँ शीर्षकअनुसार देखिन्छ।'))}</section></div>`;
    },
    work(p) {
      const t = [...p.tasks].sort((a, b) => (a.pct >= 100) - (b.pct >= 100) || (a.due < b.due ? -1 : 1)), b = D.toBS(D.today()), yr = [];
      for (let y = b.y - 1; y <= Math.min(D.END, b.y + 4); y++) yr.push(y);
      const sel = (n, list, cur, txt) => `<select name="${n}" aria-label="${txt}">${list.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
      return `<form data-form="task">${field(L('Job', 'काम'), inp('name'))}<fieldset class="due"><legend>${L('Due', 'म्याद')}</legend>${sel('d', Array.from({ length: 32 }, (_, i) => [i + 1, D.num(i + 1)]), b.d, L('Day', 'दिन'))}${sel('m', D.MONTHS[D.lang].map((x, i) => [i, x]), b.m, L('Month', 'महिना'))}${sel('y', yr.map(y => [y, D.num(y)]), b.y, L('Year', 'साल'))}</fieldset><button class="b go">${L('Add', 'थप्नुहोस्')}</button></form>
      ${t.length ? `<table class="stack"><thead><tr><th>${L('Job', 'काम')}</th><th>${L('Progress', 'प्रगति')}</th><th></th></tr></thead><tbody>${t.map(x => `<tr><td><b>${esc(x.name)}</b><small class="${late(x) ? 'bad' : ''}">${late(x) ? L('Late, was due', 'ढिला, म्याद') : L('Due', 'म्याद')} ${D.fmt(x.due)}</small></td><td><input type="range" min="0" max="100" step="5" value="${Number(x.pct) || 0}" data-pct="${x.id}" aria-label="${L('Progress', 'प्रगति')}: ${esc(x.name)}"> <output>${D.num(x.pct)}%</output></td><td class="r">${del('tasks', x.id, x.name)}</td></tr>`).join('')}</tbody></table>` : empty(L('List the jobs ahead with a due date. Late ones rise to the top.', 'आउने काम म्यादसहित लेख्नुहोस्। ढिला भएको माथि आउँछ।'))}`;
    },
    issues(p) {
      const o = ['high', 'mid', 'low'], l = [...p.issues].sort((a, b) => !!a.done - !!b.done || o.indexOf(a.pri) - o.indexOf(b.pri) || (a.date < b.date ? -1 : 1));
      return `<form data-form="issue">${field(L('What is the problem?', 'समस्या के हो?'), inp('title'))}${field(L('How urgent', 'कति जरुरी'), `<select name="pri">${opts(PRI, 'mid')}</select>`, 's')}<button class="b go">${L('Add', 'थप्नुहोस्')}</button></form>
      ${l.length ? `<table class="stack"><tbody>${l.map(i => `<tr><td><b>${esc(i.title)}</b><small>${i.done ? `${L('Fixed', 'समाधान')} ${D.fmt(i.done)}` : `<span class="tag ${i.pri === 'high' ? 'bad' : ''}">${tr(PRI, i.pri)}</span>, ${L('since', 'देखि')} ${D.fmt(i.date)}`}</small></td><td class="r"><button class="b" data-act="fix" data-id="${i.id}">${i.done ? L('Reopen', 'फेरि खोल्नुहोस्') : L('Mark fixed', 'समाधान भयो')}</button> ${del('issues', i.id, i.title)}</td></tr>`).join('')}</tbody></table>` : empty(L('Nothing is stuck. Write problems here when they come up.', 'केही रोकिएको छैन। समस्या आए यहाँ लेख्नुहोस्।'))}`;
    }
  };

  function start() {
    return `<main class="start"><h1>${L('Start your site', 'आफ्नो साइट सुरु गर्नुहोस्')}</h1><p>${broken ? L('The saved register could not be read. Restore a backup, or start again. Starting again replaces the unreadable data.', 'सुरक्षित खाता पढ्न सकिएन। ब्याकअप ल्याउनुहोस् वा नयाँ सुरु गर्नुहोस्। नयाँ सुरु गर्दा पढ्न नसकिएको डाटा हट्छ।') : L('It stays on this device. You need only a name.', 'यही उपकरणमा रहन्छ। नाम भए पुग्छ।')}</p>
      <form data-form="site">${field(L('Site name', 'साइटको नाम'), inp('name'))}${field(L('Budget in rupees (optional)', 'बजेट रुपैयाँमा (ऐच्छिक)'), '<input name="budget" type="number" min="0" max="99999999999" inputmode="numeric">')}<button class="btn">${L('Create site', 'साइट बनाउनुहोस्')}</button></form>
      <div class="row"><button class="b" data-act="sample">${L('Look around a sample site', 'नमुना साइट हेर्नुहोस्')}</button><button class="b" data-act="restore">${L('Restore from backup', 'ब्याकअपबाट ल्याउनुहोस्')}</button>${db.projects.length ? `<button class="b" data-act="cancel">${L('Back', 'फर्कनुहोस्')}</button>` : ''}</div></main>`;
  }

  function render() {
    const p = P(), t = tab(), home = `<a class="brand" href="index.html" aria-label="Dhalan"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 8h56v13H4zM11 21h10v35H11zM43 21h10v35H43z" fill="currentColor"/></svg><span>${L('Dhalan', 'ढलान')}</span></a>`;
    const lg = `<button data-act="lang" lang="${L('ne', 'en')}">${L('नेपाली', 'English')}</button>`;
    if (!p || adding) { root.innerHTML = `<header class="bar">${home}<span style="margin-left:auto"></span>${lg}</header>${start()}`; return; }
    const N = NAMES();
    root.innerHTML = `<header class="bar">${home}<select id="site" aria-label="${L('Site', 'साइट')}">${db.projects.map(x => `<option value="${esc(x.id)}"${x === p ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="+">${L('Add another site', 'अर्को साइट थप्नुहोस्')}</option></select>${lg}</header>
      <div class="shell"><nav class="tabs" aria-label="${L('Register', 'खाता')}">${TABS.map(k => `<a href="#${k}"${k === t ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${N[k]}</a>`).join('')}</nav>
      <main class="pane"><div class="date"><h1>${D.fmt(date)}<small>${D.DAYS[D.lang][D.weekday(date)]}, ${D.adShort(date)}</small></h1><button class="b" data-act="step" data-n="-1" aria-label="${L('Previous day', 'अघिल्लो दिन')}">${arrow(-1)}</button><button class="b" data-act="now" ${date === D.today() ? 'disabled' : ''}>${L('Today', 'आज')}</button><button class="b" data-act="step" data-n="1" ${date >= D.today() ? 'disabled' : ''} aria-label="${L('Next day', 'अर्को दिन')}">${arrow(1)}</button></div>${V[t](p)}</main></div>`;
  }
  // Re-render while keeping keyboard focus on the control that was used.
  function redraw() {
    const a = document.activeElement, act = a?.dataset?.act;
    const q = act && `[data-act="${act}"]` + ['id', 'v', 'n', 'iso'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${a.dataset[k]}"]`).join('');
    render(); if (q) root.querySelector(q)?.focus({ preventScroll: true });
  }

  /* ---- actions ---- */
  const blank = (name, budget) => ({ id: uid(), name, budget, workers: [], att: {}, mats: [], moves: [], cash: [], tasks: [], issues: [] });
  function sampleSite() {
    const p = blank(L('Sample: Bhaisepati house', 'नमुना: भैंसेपाटीको घर'), 8500000), t = D.today(), ago = n => D.add(t, -n);
    p.workers = [['Ram Bahadur', 'राम बहादुर', 'mason', 1500], ['Sita Tamang', 'सीता तामाङ', 'helper', 1000], ['Bikash Rai', 'विकास राई', 'bar', 1600], ['Hari Chaudhary', 'हरि चौधरी', 'carpenter', 1550], ['Gita BK', 'गीता वि.क.', 'helper', 1000]].map(([e, n, trade, wage]) => ({ id: uid(), name: L(e, n), trade, wage }));
    p.mats = [['Cement (OPC)', 'सिमेन्ट (ओपीसी)', 'bag', 40], ['Rebar 12 mm', 'डन्डी १२ एमएम', 'kg', 300], ['Sand', 'बालुवा', 'tipper', 1], ['Bricks', 'इँटा', 'pcs', 1000]].map(([e, n, unit, low]) => ({ id: uid(), name: L(e, n), unit, low }));
    [[0, 'in', 200, 13], [0, 'out', 85, 9], [0, 'out', 82, 3], [1, 'in', 1800, 12], [1, 'out', 1240, 4], [2, 'in', 4, 12], [2, 'out', 2, 6], [3, 'in', 6000, 10], [3, 'out', 2500, 1]].forEach(([m, type, qty, n]) => p.moves.push({ id: uid(), date: ago(n), mid: p.mats[m].id, type, qty, note: '' }));
    p.cash = [['in', 500000, '', 13], ['out', 168000, 'material', 12], ['out', 9500, 'transport', 10], ['out', 1450, 'food', 4], ['out', 12000, 'tools', 3], ['out', 850, 'food', 0]].map(([type, amt, cat, n]) => ({ id: uid(), date: ago(n), type, amt, cat, wid: '', note: '' }));
    p.cash.push({ id: uid(), date: ago(5), type: 'out', amt: 8000, cat: 'wages', wid: p.workers[0].id, note: '' });
    for (let n = 13; n >= 0; n--) { const d = ago(n); if (D.weekday(d) === 6) continue; p.att[d] = {}; p.workers.forEach((w, i) => { const k = (n * 3 + i * 5) % 11; p.att[d][w.id] = { s: k === 0 ? 0 : k === 1 ? .5 : 1, ot: k === 7 ? 2 : 0 }; }); }
    p.tasks = [['First-floor columns', 'पहिलो तलाको पिलर', -4, 100], ['Slab rebar', 'छतको डन्डी', -1, 80], ['Slab casting', 'छत ढलान', 6, 0], ['Brick wall, ground floor', 'भुइँतलाको गारो', 15, 35]].map(([e, n, o, pct]) => ({ id: uid(), name: L(e, n), due: D.add(t, o), pct }));
    p.issues = [{ id: uid(), title: L('Water pump not working', 'पानीको पम्प चलेन'), pri: 'high', date: ago(1) }];
    db.projects.push(p); db.current = p.id;
  }
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // Leading = + - @ in text would run as a formula in Excel, so those cells are prefixed.
  const csv = rows => '\ufeff' + rows.map(r => r.map(c => { let s = String(c ?? ''); if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }).join(',')).join('\r\n');
  const bsIso = d => { const b = D.toBS(d); return b ? `${b.y}-${String(b.m + 1).padStart(2, '0')}-${String(b.d).padStart(2, '0')}` : ''; };
  const go = d => { if (d <= D.today() && D.toBS(d)) { date = d; view = D.toBS(d); } };

  function restore() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try {
        const x = JSON.parse(await f.files[0].text()); if (!valid(x)) throw 0;
        if (db.projects.length && !confirm(L('Replace everything in this register with the backup?', 'यो खाताको सबै विवरण ब्याकअपले साट्ने?'))) return;
        db = x; broken = adding = false; save(L('Backup restored', 'ब्याकअप आयो')); render();
      } catch (e) { toast(L('That file is not a Dhalan backup.', 'यो ढलानको ब्याकअप फाइल होइन।')); }
    }; f.click();
  }

  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const p = P(), x = b.dataset;
    switch (x.act) {
      case 'lang': D.setLang(D.lang === 'ne' ? 'en' : 'ne'); break;
      case 'day': go(x.iso); break;
      case 'step': go(D.add(date, +x.n)); break;
      case 'now': go(D.today()); break;
      case 'month': { let m = view.m + +x.n, y = view.y; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } if (y >= D.START && y <= D.END) view = { y, m, d: 1 }; break; }
      case 'att': { const a = p.att[date] ||= {}, v = +x.v; if (a[x.id]?.s === v) delete a[x.id]; else a[x.id] = { s: v, ot: v ? a[x.id]?.ot || 0 : 0 }; save(); break; }
      case 'fix': { const i = p.issues.find(i => i.id === x.id); if (i.done) delete i.done; else i.done = D.today(); save(); break; }
      case 'del': {
        const used = x.list === 'workers' ? L('Their attendance and wages owed go too.', 'हाजिरी र बाँकी ज्याला पनि मेटिन्छ।') : x.list === 'mats' ? L('Its deliveries and use go too.', 'यसको आम्दानी र खपत पनि मेटिन्छ।') : '';
        if (!confirm(`${L('Delete this entry?', 'यो प्रविष्टि मेटाउने?')} ${used}`)) return;
        p[x.list] = p[x.list].filter(o => o.id !== x.id);
        if (x.list === 'mats') p.moves = p.moves.filter(v => v.mid !== x.id);
        if (x.list === 'workers') Object.values(p.att).forEach(d => delete d[x.id]);
        save(L('Deleted', 'मेटियो')); break;
      }
      case 'copy': try { await navigator.clipboard.writeText(report(p)); toast(L('Report copied', 'रिपोर्ट कपी भयो')); } catch (err) { toast(L('Copying is blocked here. Select the text instead.', 'यहाँ कपी गर्न मिलेन। अक्षर छानेर कपी गर्नुहोस्।')); } return;
      case 'print': window.print(); return;
      case 'backup': download(`dhalan-backup-${bsIso(D.today())}.json`, JSON.stringify(db), 'application/json'); return;
      case 'restore': restore(); return;
      case 'delsite': if (!confirm(L(`Delete "${p.name}" and everything in it? This cannot be undone.`, `"${p.name}" र यसको सबै विवरण मेटाउने? फिर्ता आउँदैन।`))) return; db.projects = db.projects.filter(o => o !== p); db.current = db.projects[0]?.id || null; save(L('Site deleted', 'साइट मेटियो')); break;
      case 'csvatt': download(`attendance-${bsIso(D.today())}.csv`, csv([['Date BS', 'Date AD', 'Name', 'Trade', 'Day', 'Overtime hours', 'Wage earned'], ...Object.keys(p.att).sort().flatMap(d => p.workers.filter(w => p.att[d][w.id]).map(w => [bsIso(d), d, w.name, TRADES[w.trade]?.[0], p.att[d][w.id].s, p.att[d][w.id].ot, wage(w, p.att[d][w.id])]))]), 'text/csv'); return;
      case 'csvcash': download(`cash-${bsIso(D.today())}.csv`, csv([['Date BS', 'Date AD', 'Received', 'Spent', 'Heading', 'Worker', 'Note'], ...[...p.cash].sort((a, c) => a.date < c.date ? -1 : 1).map(c => [bsIso(c.date), c.date, c.type === 'in' ? c.amt : '', c.type === 'out' ? c.amt : '', c.type === 'out' ? CATS[c.cat]?.[0] : '', p.workers.find(w => w.id === c.wid)?.name, c.note])]), 'text/csv'); return;
      case 'sample': sampleSite(); adding = broken = false; save(); break;
      case 'cancel': adding = false; break;
    }
    redraw();
  });
  root.addEventListener('change', e => {
    const x = e.target, p = P();
    if (x.id === 'site') { if (x.value === '+') adding = true; else { db.current = x.value; save(); } render(); }
    else if (x.dataset.ot) { const a = p.att[date]?.[x.dataset.ot]; if (a) { a.ot = Math.min(16, Math.max(0, +x.value || 0)); save(); render(); root.querySelector(`[data-ot="${x.dataset.ot}"]`)?.focus(); } }
    else if (x.dataset.pct) { p.tasks.find(t => t.id === x.dataset.pct).pct = +x.value; save(); render(); root.querySelector(`[data-pct="${x.dataset.pct}"]`)?.focus(); }
    // A wage payment and a named worker belong together.
    else if (x.name === 'wid' && x.value) { x.form.type.value = 'out'; x.form.cat.value = 'wages'; }
  });
  root.addEventListener('input', e => { if (e.target.dataset.pct) e.target.nextElementSibling.textContent = D.num(e.target.value) + '%'; });
  root.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, p = P(), v = Object.fromEntries(new FormData(f)), id = uid();
    for (const k of ['name', 'title', 'note']) if (k in v) v[k] = v[k].trim();
    if (v.name === '' || v.title === '') { toast(L('Write a name first.', 'पहिले नाम लेख्नुहोस्।')); return; }
    switch (f.dataset.form) {
      case 'site': { const s = blank(v.name, +v.budget || 0); db.projects.push(s); db.current = s.id; adding = broken = false; break; }
      case 'worker': p.workers.push({ id, name: v.name, trade: v.trade, wage: +v.wage }); break;
      case 'mat': p.mats.push({ id, name: v.name, unit: v.unit, low: +v.low }); break;
      case 'move': {
        const m = p.mats.find(m => m.id === v.mid), left = stock(p, m);
        if (v.type === 'out' && +v.qty > left) { toast(L(`Only ${D.group(left)} left. Record the delivery first.`, `${D.group(left)} मात्र बाँकी छ। पहिले आएको सामान लेख्नुहोस्।`)); return; }
        p.moves.push({ id, date, mid: v.mid, type: v.type, qty: +v.qty, note: v.note }); break;
      }
      case 'cash': p.cash.push({ id, date, type: v.type, amt: +v.amt, cat: v.type === 'out' ? v.cat : '', wid: v.type === 'out' ? v.wid : '', note: v.note }); break;
      case 'task': if (+v.d > D.len(+v.y, +v.m)) { toast(L('That month has fewer days.', 'त्यो महिनामा त्यति दिन छैन।')); return; } p.tasks.push({ id, name: v.name, due: D.toAD(+v.y, +v.m, +v.d), pct: 0 }); break;
      case 'issue': p.issues.push({ id, title: v.title, pri: v.pri, date }); break;
    }
    save(L('Saved', 'सुरक्षित भयो')); render(); root.querySelector(`form[data-form="${f.dataset.form}"] input`)?.focus({ preventScroll: true });
  });
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  // Another tab saved: take its copy so neither overwrites the other.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { const x = JSON.parse(e.newValue); if (valid(x)) { db = x; render(); } } catch (err) {} } });

  if (/[?&]sample\b/.test(location.search) && !broken) {
    if (!db.projects.some(p => /^(Sample:|नमुना:)/.test(p.name))) { sampleSite(); save(); }
    else db.current = db.projects.find(p => /^(Sample:|नमुना:)/.test(p.name)).id;
    history.replaceState(null, '', 'app.html' + location.hash);
  }
  render();
})();
