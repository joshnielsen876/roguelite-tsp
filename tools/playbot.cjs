// Plays the real game in a browser and reports errors. Usage: node tools/playbot.cjs URL OUTDIR SECONDS [WIDTH HEIGHT] [PERSON ACT SCALE]
const { chromium } = require('playwright');
(async () => {
  const [url = 'http://localhost:5199/', out = '/tmp/bot', secs = '50', w = '1280', hh = '720', person = 'june', act = '0', scale = '1'] = process.argv.slice(2);
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +hh }, deviceScaleFactor: +scale }); p.setDefaultTimeout(4000);
  const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(e.stack));
  await p.addInitScript(who => { if (!localStorage.getItem('lastmile.meta')) localStorage.setItem('lastmile.meta', JSON.stringify({ v: 1, runs: 0, tenure: 200, unlocked: ['june', 'tidy', 'opinion', who], person: who, opts: undefined })); }, person);
  await p.goto(url + '#test'); await p.waitForFunction(() => globalThis.app?.meta, null, { timeout: 20000 }); await p.waitForTimeout(300);
  const shot = {}; const S = async (k, n = 1) => { shot[k] = (shot[k] || 0) + 1; if (shot[k] <= n) { await p.waitForTimeout(450); await p.screenshot({ path: `${out}/${k}-${shot[k]}.jpg`, type: 'jpeg', quality: 88 }); } };
  await p.evaluate(() => { app.meta.opts.speed = 6; app.meta.flags.prologue = 1; app.meta.opts.motion = false; document.documentElement.classList.add('still'); app.go('depot'); });
  const end = Date.now() + secs * 1000; const log = []; let last = '', same = 0;
  while (Date.now() < end && !errs.length) {
    if (process.env.RELOAD && Math.random() < .06 && await p.evaluate(() => !!app.run)) { await p.reload(); await p.waitForTimeout(350); const c = await p.$('text=Continue'); if (!c) { errs.push('No Continue button after a reload'); break; } await c.click(); shot.reloads = (shot.reloads || 0) + 1; await p.waitForTimeout(150); continue; }
    const st = await p.evaluate(() => { const q = s => document.querySelector(s); return { vn: !!q('.vn:not(.out)'), opts: !!q('.vn:not(.out) .opts button'), veil: !!q('.veil'), scr: [...document.querySelectorAll('.screen, .roam')].map(e => e.className).join(' '), rec: !!q('.receipt'), walking: !!q('.walking'), run: app.run && { a: app.run.act, c: app.run.circuit, d: app.run.depth, s: app.run.standing, m: app.run.money, ph: app.run.phase, dr: app.run.drift } }; });
    const key = JSON.stringify(st); same = key === last ? same + 1 : 0; last = key; if (same > 80) { errs.push(JSON.stringify(await p.evaluate(() => { try { const P = plan; const o = P.best(); P.set(o); return { o, route: P.run.route, same: P.run === app.run, r2: app.run.route }; } catch (e) { return String(e.stack); } }))); errs.push('Stuck at ' + key); await S('stuck'); break; }
    const js = f => p.evaluate(f);
    if (process.env.IMMORTAL) await p.evaluate(() => { if (app.run && app.run.phase === 'plan') app.run.standing = Math.max(app.run.standing, 20); });
    if (st.vn) { if (st.opts) { await S('choice', 3); await js(() => { const o = [...document.querySelectorAll('.vn:not(.out) .opts button:not(:disabled)')]; o[Math.floor(Math.random() * o.length)].click(); }); } else await js(() => document.querySelector('.vn:not(.out)').click()); }
    else if (st.veil) { await S('modal', 3); await js(() => { const v = [...document.querySelectorAll('.veil')].pop(); (v.querySelector('.pick:not(:disabled)') ?? v.querySelector('[data-first]') ?? v.querySelector('button'))?.click(); }); }
    else if (/roam/.test(st.scr)) {
      await S('motel', 6);
      if (+act && !st.run) { await p.evaluate(a => { const m = app.meta; m.flags.opening = 1; m.runs = 2; app.go('depot'); }, +act); await p.waitForTimeout(200); await js(() => roamTo('desk')); await p.waitForTimeout(300); await js(() => document.querySelector('.starting .primary')?.click()); await p.waitForTimeout(1300);
        await p.evaluate(a => { const r = app.run; r.act = a - 1; r.vehicle = ['foot', 'moped', 'sedan', 'duster', 'coat'][a]; r.phase = 'garage'; r.garage = ['tube', 'ferry']; document.querySelectorAll('.vn').forEach(v => v.remove()); app.go('run'); }, +act); }
      else await js(() => { const news = [...document.querySelectorAll('.roam [data-spot].news')].map(e => e.dataset.spot); const btn = document.querySelector('.roam-corner button:not(.quiet)');
        if (news.length && Math.random() < .8) return roamTo(news[Math.floor(Math.random() * news.length)]); if (btn) return btn.click(); for (const id of ['bed', 'four', 'office', 'out', 'back']) if (roamTo(id)) return; });
      await p.waitForTimeout(250);
    }
    else if (/chart/.test(st.scr)) { await S('chart-act' + (st.run.a + 1)); await js(() => { const o = [...document.querySelectorAll('.node.can')]; o[Math.floor(Math.random() * o.length)]?.click(); }); }
    else if (st.rec) { await S('receipt', 2); log.push(JSON.stringify(st.run)); await js(() => document.querySelector('.receipt .primary').click()); }
    else if (/plan/.test(st.scr)) { if (st.walking) { await p.waitForTimeout(40); continue; } await S('plan-act' + (st.run.a + 1), 1); await js(() => { const f = [...document.querySelectorAll('.fav:not(.empty):not([aria-disabled=true])')]; plan.set(plan.best()); }); await S('route-act' + (st.run.a + 1), 2); await js(() => [...document.querySelectorAll('.go .primary')][0].click()); }
    else if (/reward/.test(st.scr)) { await S('reward', 2); await js(() => { const o = [...document.querySelectorAll('.offer')]; o[Math.floor(Math.random() * o.length)].click(); }); }
    else if (/shop/.test(st.scr)) { await S('shop', 2); await js(() => { const o = [...document.querySelectorAll('.price:not(:disabled)')].filter(x => x.getAttribute('aria-disabled') !== 'true'); if (o.length && Math.random() < .7) o[Math.floor(Math.random() * o.length)].click(); else [...document.querySelectorAll('button')].find(x => /Back on the road/.test(x.textContent)).click(); }); }
    else if (/garage/.test(st.scr)) { await S('garage', 2); await js(() => document.querySelector('.offer').click()); }
    else if (/ending/.test(st.scr)) { await S('ending'); await js(() => document.querySelector('.primary').click()); }
    else if (/over/.test(st.scr)) { await S('over'); log.push('RUN OVER'); await js(() => document.querySelector('.final .primary').click()); }
    await p.waitForTimeout(25);
  }
  console.log(log.join('\n')); console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'No errors'); console.log(Object.entries(shot).map(x => x.join(':')).join(' ')); await b.close();
})();
