/* Shared by the landing page and the register: Bikram Sambat dates, Nepali numerals, language, house drawing. */
(function () {
  // Month lengths for 2080–2090 BS. 1 Baisakh 2080 = 14 April 2023.
  const START = 2080, EPOCH = Date.UTC(2023, 3, 14), DAY = 864e5;
  const LEN = [
    [31,32,31,32,31,30,30,30,29,29,30,30],[31,32,31,32,31,30,30,30,29,30,29,31],
    [31,31,32,31,31,31,30,29,30,29,30,30],[31,31,32,31,31,31,30,29,30,29,30,30],
    [31,31,32,31,31,30,30,30,29,30,30,30],[31,32,31,32,30,31,30,30,29,30,30,30],
    [30,32,31,32,31,30,30,30,29,30,30,30],[31,31,32,31,31,31,30,30,29,30,30,30],
    [30,31,32,32,30,31,30,30,29,30,30,30],[30,32,31,32,31,30,30,30,29,30,30,30],
    [30,32,31,32,31,30,30,30,29,30,30,30]];
  const MONTHS = {
    en: ['Baisakh','Jestha','Asar','Saun','Bhadau','Asoj','Kartik','Mangsir','Poush','Magh','Falgun','Chait'],
    ne: ['बैशाख','जेठ','असार','साउन','भदौ','असोज','कात्तिक','मंसिर','पुस','माघ','फागुन','चैत']
  };
  const DAYS = {
    en: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
    ne: ['आइत','सोम','मंगल','बुध','बिही','शुक्र','शनि']
  };
  const AD = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ts = iso => Date.parse(iso + 'T00:00:00Z');
  const isoOf = t => new Date(t).toISOString().slice(0, 10);

  function toBS(iso) {
    let n = Math.round((ts(iso) - EPOCH) / DAY);
    if (!(n >= 0)) return null;
    for (let y = 0; y < LEN.length; y++) for (let m = 0; m < 12; m++) {
      if (n < LEN[y][m]) return { y: START + y, m, d: n + 1 };
      n -= LEN[y][m];
    }
    return null;
  }
  function toAD(y, m, d) {
    let n = d - 1;
    for (let i = 0; i < y - START; i++) n += LEN[i].reduce((a, b) => a + b);
    for (let i = 0; i < m; i++) n += LEN[y - START][i];
    return isoOf(EPOCH + n * DAY);
  }

  let lang = 'en';
  try { lang = localStorage.getItem('dhalan.lang') || (/^ne/i.test(navigator.language) ? 'ne' : 'en'); } catch (e) {}
  if (lang !== 'ne') lang = 'en';

  const num = s => lang === 'ne' ? String(s).replace(/\d/g, d => '०१२३४५६७८९'[d]) : String(s);
  const group = n => num((Math.round(n * 100) / 100).toLocaleString('en-IN'));
  const D = window.Dhalan = {
    START, END: START + LEN.length - 1, MONTHS, DAYS, toBS, toAD, num, group,
    get lang() { return lang; },
    setLang(l) { lang = l; try { localStorage.setItem('dhalan.lang', l); } catch (e) {} document.documentElement.lang = l; },
    len: (y, m) => LEN[y - START][m],
    weekday: iso => new Date(ts(iso)).getUTCDay(),
    add: (iso, n) => isoOf(ts(iso) + n * DAY),
    // Nepal is UTC+5:45 all year, whatever the device clock's zone says.
    today: () => isoOf(Date.now() + 345 * 6e4),
    money: n => (n < 0 ? '−' : '') + (lang === 'ne' ? 'रु ' : 'Rs ') + group(Math.abs(n)),
    fmt(iso, withYear = true) {
      const b = toBS(iso); if (!b) return iso;
      return `${num(b.d)} ${MONTHS[lang][b.m]}${withYear ? ' ' + num(b.y) : ''}`;
    },
    adDay: iso => Number(iso.slice(8)),
    adShort: iso => `${Number(iso.slice(8))} ${AD[Number(iso.slice(5, 7)) - 1]}`,

    /* A two-bay house frame at a stage of work, 0 to 1:
       columns, then props and formwork, then rebar, then the slab. */
    house(stage, big) {
      const s = [];
      const p = (d, c, w) => s.push(`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`);
      const ink = 'var(--ink)', red = 'var(--red)';
      p('M2 46H78', ink, 2);
      const h = Math.min(1, .25 + stage / .3), top = 46 - 28 * h;
      [12, 40, 68].forEach(x => {
        p(`M${x} 46V${top}`, ink, 5);
        if (stage < .95) p(`M${x - 1.5} ${top}v-5M${x + 1.5} ${top}v-5`, red, 1);
      });
      if (stage > .3) {
        const n = Math.min(8, Math.ceil((stage - .3) / .25 * 8));
        if (stage < 1.1) [18, 23, 28.5, 34, 46, 51, 56.5, 62].slice(0, n).forEach(x => p(`M${x} 46V20`, ink, .9));
        p(`M6 18.5H${6 + 68 * Math.min(1, n / 8)}`, ink, 1.6);
      }
      if (stage > .55 && stage < .95) {
        const n = Math.min(12, Math.ceil((stage - .55) / .3 * 12));
        for (let i = 0; i < n; i++) p(`M${8.5 + i * 5.7} 12v4`, red, 1);
        p(`M6 14H${8 + n * 5.6}`, red, 1.3);
      }
      if (stage >= .95) s.push(`<rect x="5" y="11" width="70" height="8" fill="${red}"/>`);
      return `<svg viewBox="0 0 80 48" aria-hidden="true"${big ? ' class="big"' : ''}>${s.join('')}</svg>`;
    }
  };
  document.documentElement.lang = lang;
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
