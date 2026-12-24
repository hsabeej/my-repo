(function () {
  const D = Dhalan, $ = s => document.querySelector(s);
  const Y = 2083, M = 7, SLAB = 24; // Mangsir 2083: illustrative data for the sample site
  let open = SLAB;
  const L = (en, ne) => D.lang === 'ne' ? ne : en;

  function sample(d) {
    const iso = D.toAD(Y, M, d), off = D.weekday(iso) === 6;
    const stage = d <= SLAB ? d === SLAB ? 1 : (d / SLAB) * .92 : 1.05;
    const [en, ne] = off ? ['Saturday, site closed', 'शनिबार, साइट बन्द']
      : d <= 7 ? ['Columns: shuttering and concrete', 'पिलर: फर्मा र कंक्रिट']
      : d <= 13 ? ['Slab formwork and props', 'छतको फर्मा र टेको']
      : d < SLAB ? ['Tying slab rebar', 'छतको डन्डी बाँध्ने']
      : d === SLAB ? ['Slab casting', 'छत ढलान']
      : ['Curing the slab', 'छतमा पानी हाल्ने'];
    const people = off ? 0 : d === SLAB ? 26 : d > SLAB ? 3 : 7 + (d * 5) % 4;
    const cement = off ? 0 : d === SLAB ? 118 : d <= 7 ? 9 + d % 3 : 0;
    const cash = off ? 0 : d === SLAB ? 64200 : 1850 + (d * 730) % 4100;
    return { iso, off, stage, title: L(en, ne), people, cement, cash };
  }

  function report() {
    const s = sample(SLAB);
    return [
      L('Bhaisepati house', 'भैंसेपाटीको घर') + ', ' + D.fmt(s.iso), '',
      `${L('People', 'जनशक्ति')}: ${D.num(s.people)}`,
      `${L('Work', 'काम')}: ${s.title}, ${D.num(100)}%`,
      `${L('Cement used', 'सिमेन्ट खपत')}: ${D.num(s.cement)} ${L('bags', 'बोरा')}`,
      `${L('Spent', 'खर्च')}: ${D.money(s.cash)}`,
      `${L('Problem', 'समस्या')}: ${L('water pump failed, urgent', 'पानीको पम्प बिग्रियो, जरुरी')}`
    ].join('\n');
  }

  function patro(animate) {
    const first = D.weekday(D.toAD(Y, M, 1)), n = D.len(Y, M);
    let h = D.DAYS[D.lang].map(x => `<div class="wd">${x}</div>`).join('');
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<div class="cell blank"></div>');
    for (let d = 1; d <= n; d++) {
      const s = sample(d);
      cells.push(`<button type="button" class="cell${s.off ? ' off' : ''}${d === SLAB ? ' slab' : ''}" style="--i:${animate ? d : 0}" data-d="${d}" aria-expanded="${d === open}" aria-label="${D.fmt(s.iso)}: ${s.title}">
        <span class="n">${D.num(d)}</span><span class="ad">${D.adDay(s.iso)}</span>
        <span class="w">${s.people ? `${D.num(s.people)} <i>${L('people', 'जना')}</i>` : ''}</span>${s.off ? '<span></span>' : D.house(s.stage)}</button>`);
    }
    while (cells.length % 7) cells.push('<div class="cell blank"></div>');
    if (open) {
      const s = sample(open), at = Math.ceil((first + open) / 7) * 7;
      cells.splice(at, 0, `<div class="sheet" role="region" aria-label="${D.fmt(s.iso)}">${D.house(s.stage, true)}
        <div><h2>${s.title}</h2><p>${D.fmt(s.iso)} (${D.adShort(s.iso)})</p></div>
        <dl class="rows"><dt>${L('People on site', 'साइटमा जनशक्ति')}</dt><dd>${D.num(s.people)}</dd>
        <dt>${L('Cement used', 'सिमेन्ट खपत')}</dt><dd>${D.num(s.cement)} ${L('bags', 'बोरा')}</dd>
        <dt>${L('Spent', 'खर्च')}</dt><dd>${D.money(s.cash)}</dd></dl></div>`);
    }
    $('#patro').innerHTML = h + cells.join('');
    if (!animate) $('#patro').querySelectorAll('button.cell').forEach(e => e.style.animation = 'none');
  }

  function text() {
    document.querySelectorAll('[data-ne]').forEach(e => {
      if (e.dataset.en === undefined) e.dataset.en = e.textContent;
      e.textContent = D.lang === 'ne' ? e.dataset.ne : e.dataset.en;
    });
    $('#lang').textContent = L('नेपाली', 'English');
    $('#lang').lang = L('ne', 'en');
    $('#p-month').textContent = `${D.MONTHS[D.lang][M]} ${D.num(Y)}`;
    $('#msg').textContent = report();
    const t = D.today();
    $('#today').textContent = D.toBS(t) ? `${L('It is', 'आज')} ${D.fmt(t)}${L('.', '।')}` : '';
    $('#h-date').textContent = `${D.fmt(D.toAD(Y, M, SLAB))}`;
    $('#h-lakh').textContent = D.money(12500000);
  }

  $('#lang').onclick = () => { D.setLang(D.lang === 'ne' ? 'en' : 'ne'); text(); patro(); };
  $('#patro').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = +b.dataset.d; open = open === d ? 0 : d; patro();
    $(`#patro [data-d="${d}"]`).focus({ preventScroll: true });
  };
  text(); patro(true);
})();
