/* =====================================================================
   🔄 العرض التزامني: عرض المعلمة ↔ أجهزة الطالبات (Firebase Realtime Database)
   ---------------------------------------------------------------------
   • المعلمة تفتح:    index.html?teacher     ← تدخل برمزها ورقمها السري
   • الطالبات يفتحن:  index.html?room=101    ← (أو index.html وتكتب الطالبة رمز الفصل = رمز المعلمة)

   شكل البيانات (قاعدة بيانات واحدة لكل العروض):
     teachers/{رمز المعلمة}                 ← { name, pin, decks:{ logic-ai:true, ... } } من لوحة الإدارة
     staff/{رمز المعلمة}/{uid}              ← جهاز المعلمة بعد إدخال الرقم السري الصحيح
     sessions/{رمز المعلمة}/{العرض}/state       ← الشريحة الحالية + وضعها + التصفيق
     sessions/{رمز المعلمة}/{العرض}/viewers     ← أجهزة الطالبات المتصلة
     sessions/{رمز المعلمة}/{العرض}/answers     ← إجابات الطالبات
     sessions/{رمز المعلمة}/{العرض}/ideas       ← أفكار العصف الذهني

   ماذا ترى الطالبة على جهازها؟
     ✍️ شريحة سؤال أو نشاط  ← تظهر الشريحة وتجيب الطالبة على جهازها (وتصل إجابتها للمعلمة)
     📖 شريحة قراءة          ← تظهر الشريحة للطالبة لتقرأها
     👀 شريحة شرح            ← شاشة «تابعي الشرح مع المعلمة»
   ولتغيير شريحة بعينها أضيفي في إعدادها داخل SLIDES:  students:'answer'  أو  'read'  أو  'watch'
   وتستطيع المعلمة تبديل وضع الشريحة الحالية أثناء الحصة من زر الوضع في شريط التحكم.

   إذا كانت إعدادات Firebase فارغة أو لا يوجد إنترنت يعمل العرض عاديًا بدون مزامنة.
   ===================================================================== */

const SYNC = {
  /* 1) إعدادات مشروع Firebase (من: Project settings ← Your apps ← SDK setup and configuration ← Config) */
  firebase: {
    apiKey: 'AIzaSyCdNN7Ateo-hfif01R_kXWMDYaIkI2EhQk',
    authDomain: 'cyber-security-39844.firebaseapp.com',
    databaseURL: 'https://cyber-security-39844-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'cyber-security-39844',
    storageBucket: 'cyber-security-39844.firebasestorage.app',
    messagingSenderId: '944452781667',
    appId: '1:944452781667:web:3e358336920ca463fdda56'
  },
  /* 2) معرّف هذا العرض في قاعدة البيانات (هو نفسه المفتاح في teachers/{رمز}/decks) */
  deck: 'logic-ai',
  /* 3) وضع كل نوع من الشرائح على أجهزة الطالبات */
  modes: {
    answer: ['mcq', 'tf', 'challenge', 'brainstorm', 'gpt', 'kwl'],
    read:   ['goals', 'read', 'tps', 'groups', 'hots', 'exit', 'closing']
    /* بقية الأنواع ← watch (تابعي الشرح مع المعلمة) */
  },
  sdk: 'https://www.gstatic.com/firebasejs/10.12.2/'
};

(function(){
  const cfg = SYNC.firebase;
  if (!cfg || !cfg.apiKey || !cfg.databaseURL) return;          // بدون إعدادات ← عرض عادي

  const qs = new URLSearchParams(location.search);
  const role = qs.has('teacher') ? 'teacher' : 'student';
  const DECK = SYNC.deck;
  const clean = s => String(s || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
  const KEY = role === 'teacher' ? 'sy-teacher-code' : 'sy-room';
  const store = { get(){ try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } },
                  set(v){ try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} } };
  const baseUrl = () => location.href.split('#')[0].split('?')[0];
  const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MODES = { answer: '✍️ تجيب الطالبات', read: '📖 تقرأ الطالبات', watch: '👀 متابعة الشرح' };
  const NEXT = { watch: 'read', read: 'answer', answer: 'watch' };
  const defMode = i => { const sl = SLIDES[i] || {}; if (sl.students) return sl.students;
    for (const m in SYNC.modes) if (SYNC.modes[m].includes(sl.type)) return m; return 'watch'; };
  const plain = h => { const d = document.createElement('div'); d.innerHTML = h || ''; d.querySelectorAll('small').forEach(x => x.remove()); return d.textContent.trim(); };
  document.body.classList.add('sy-' + role);

  /* ---------- الواجهة ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #syChip{display:flex;align-items:center;gap:5px;direction:rtl;color:#fff;font-weight:800;font-size:clamp(12px,.9vw,15px);white-space:nowrap;padding:0 4px}
  #syChip .dot{width:10px;height:10px;border-radius:50%;background:#FB7185;box-shadow:0 0 0 3px rgba(251,113,133,.3);flex:none}
  #syChip.on .dot{background:#34D399;box-shadow:0 0 0 3px rgba(52,211,153,.3)}
  #syChip .md.answer{background:#10B981!important}#syChip .md.read{background:#0EA5E9!important}
  #syChip .tl{background:rgba(255,255,255,.12);border-radius:999px;padding:5px 11px}
  body.sy-student #btnPrev,body.sy-student #btnNext,body.sy-student #btnNotes,body.sy-student #notes,body.sy-student #hint{display:none!important}
  /* لا تظهر الإجابات النموذجية على أجهزة الطالبات — تكشفها المعلمة على السبورة */
  body.sy-student .rq .peek-q,body.sy-student .rq .peek-a,body.sy-student .hots-btn,body.sy-student .hq .ans,
  body.sy-student .grp .peek-q,body.sy-student .grp .peek-a,body.sy-student .bs-input .idea{display:none!important}
  #syWatch{position:absolute;inset:0;z-index:40;display:none;align-items:center;justify-content:center;direction:rtl;font-family:var(--font);
    background:radial-gradient(circle at 30% 25%,rgba(124,92,255,.97),rgba(30,27,75,.98) 60%,rgba(5,7,22,.99))}
  #syWatch.on{display:flex;animation:inFade .6s}
  #syWatch .wc{text-align:center;color:#fff;max-width:1400px;padding:0 60px}
  #syWatch .eyes{font-size:220px;line-height:1;display:inline-block;animation:syeye 3s ease-in-out infinite}
  @keyframes syeye{0%,100%{transform:translateX(0)}30%{transform:translateX(-40px)}60%{transform:translateX(40px)}}
  #syWatch h2{font-family:var(--font-head);font-size:104px;font-weight:800;margin:20px 0 10px;line-height:1.4}
  #syWatch p{font-size:40px;font-weight:700;margin:0;color:var(--on-muted)}
  #syWatch .tt{display:inline-block;margin-top:34px;background:rgba(34,211,238,.1);border:2px solid rgba(34,211,238,.5);color:var(--cyan-l);border-radius:999px;padding:14px 40px;font-size:36px;font-weight:800}
  .sy-ov{position:fixed;inset:0;z-index:95;background:rgba(3,5,15,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:var(--font)}
  .sy-card{background:#fff;color:var(--ink);border-radius:28px;padding:34px 40px;width:min(560px,92vw);text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.45)}
  .sy-card.wide{width:min(900px,94vw)}
  .sy-card .big{font-size:72px;line-height:1.1}
  .sy-card h2{font-family:var(--font-head);font-size:30px;margin:8px 0}
  .sy-card p{font-size:17px;font-weight:600;color:var(--muted);margin:0 0 18px;line-height:1.7}
  .sy-card input{display:block;width:100%;font:inherit;font-size:22px;padding:12px 16px;border-radius:14px;border:2px solid var(--p4);margin:0 0 10px;outline:none;direction:ltr;text-align:center;letter-spacing:2px;-webkit-user-select:text;user-select:text}
  .sy-card input:focus{border-color:var(--p)}
  .sy-card .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:8px}
  .sy-card button{font-family:inherit;font-size:17px;font-weight:800;border:0;padding:11px 24px;border-radius:999px;background:var(--p);color:#fff;cursor:pointer}
  .sy-card button.ghost{background:var(--p5);color:var(--p)}
  .sy-card button.warn{background:#FFE4E6;color:#BE123C}
  .sy-teams{display:flex;flex-direction:column;gap:10px;margin-top:6px}
  .sy-card .sy-teams button{background:var(--c);font-size:20px;padding:14px 20px;border-radius:18px;text-align:right}
  #syChip .tm{font-family:inherit;font-weight:800;font-size:inherit;border:0;border-radius:999px;padding:5px 12px;background:rgba(255,255,255,.16);color:#fff;cursor:pointer}
  .sy-card .err{color:#E11D48;font-size:15px;min-height:22px;margin:4px 0 0}
  .sy-card .code{font-family:var(--font-head);font-size:64px;font-weight:900;color:var(--p);direction:ltr;letter-spacing:6px;margin:4px 0 10px}
  .sy-card .lnk{display:flex;align-items:center;gap:10px;text-align:start;margin:10px 0}
  .sy-card .lnk b{min-width:130px;font-size:16px}
  .sy-card code{flex:1;direction:ltr;text-align:left;background:var(--p5);border-radius:10px;padding:10px 12px;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-user-select:text;user-select:text}
  .sy-vc{position:absolute;top:-16px;left:18px;background:linear-gradient(90deg,#7C5CFF,#06B6D4);color:#fff;font-size:24px;font-weight:900;border-radius:999px;padding:2px 16px;box-shadow:0 6px 14px rgba(0,0,0,.25)}
  .opt{position:relative}
  body:not(.sy-res) .sy-vc{display:none}
  .sy-tally{position:absolute;top:34px;left:110px;z-index:30;background:rgba(255,255,255,.08);border:2px solid rgba(34,211,238,.45);color:var(--on);border-radius:999px;padding:8px 24px;font-size:26px;font-weight:800;direction:rtl;font-family:var(--font)}
  .sy-tally:empty{display:none}`;
  document.head.appendChild(css);

  const stage = document.getElementById('stage'), controls = document.getElementById('controls');
  const chip = document.createElement('span'); chip.id = 'syChip';
  controls.insertBefore(chip, controls.firstChild);
  const overlay = (html, wide) => { const o = document.createElement('div'); o.className = 'sy-ov';
    o.innerHTML = `<div class="sy-card ${wide ? 'wide' : ''}">${html}</div>`; document.body.appendChild(o); return o; };
  const copy = u => (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('✔ تم نسخ الرابط'), () => prompt('انسخي الرابط:', u));

  /* ---------- تحميل مكتبة Firebase ---------- */
  const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = SYNC.sdk + src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  chip.innerHTML = '<i class="dot"></i><span>جارٍ الاتصال…</span>';
  load('firebase-app-compat.js')
    .then(() => Promise.all([load('firebase-database-compat.js'), load('firebase-auth-compat.js')]))
    .then(start)
    .catch(() => { chip.innerHTML = '<i class="dot"></i><span>بدون مزامنة</span>'; });

  function start(){
    firebase.initializeApp(cfg);
    const db = firebase.database(), auth = firebase.auth(), SV = firebase.database.ServerValue;
    db.ref('.info/connected').on('value', s => chip.classList.toggle('on', !!s.val()));
    const _go = Deck.go.bind(Deck), _clap = clap;
    /* هل المعلمة مسجّلة ولها صلاحية هذا العرض؟ ← اسمها، أو null */
    const checkCode = code => Promise.all([db.ref(`teachers/${code}/name`).once('value'), db.ref(`teachers/${code}/decks/${DECK}`).once('value')])
      .then(([n, d]) => (n.val() && d.val() === true) ? n.val() : null).catch(() => null);
    const off = msg => { chip.innerHTML = `<i class="dot"></i><span>${msg || 'بدون مزامنة'}</span>`; };

    /* دخول مجهول (فعّليه من Authentication ← Sign-in method ← Anonymous) */
    const once = auth.onAuthStateChanged(u => {
      if (!u){ auth.signInAnonymously().catch(() => off('⚠️ فعّلي الدخول المجهول في Firebase')); return; }
      once(); role === 'teacher' ? teacher(u.uid) : student();
    });

    /* ===================== المعلمة ===================== */
    function teacher(uid){
      let code = '', ref = null, ready = false, viewers = 0, ansOff = null, ideaOff = null, showRes = false, vOff = null;
      const ovr = {}, seen = {};
      const modeOf = i => ovr[i] || defMode(i);
      const tally = document.createElement('div'); tally.className = 'sy-tally'; stage.appendChild(tally);
      const push = extra => ready ? ref.child('state').update(Object.assign({ slide: Deck.cur, mode: modeOf(Deck.cur), at: SV.TIMESTAMP, teams: Teams.sc.slice() }, extra || {})) : Promise.resolve();
      /* كل تغيير في نقاط المجموعات يصل لأجهزة الطالبات (للعرض فقط) */
      const _save = Teams.save.bind(Teams); Teams.save = function(){ _save(); push().catch(() => {}); };

      let warned = 0;
      const fail = () => { const t = Date.now(); if (t - warned > 4000){ warned = t; toast('⚠️ لم تصل الشريحة لأجهزة الطالبات — تأكدي من الإنترنت أو أعيدي الدخول'); } };
      Deck.go = function(n, first){ _go(n, first); push().catch(fail); paint(); listen(); };
      clap = function(){ _clap(); push({ clap: SV.TIMESTAMP }).catch(() => {}); };

      const paint = () => { if (!ready) return; const m = modeOf(Deck.cur);
        chip.innerHTML = `<i class="dot"></i><span>🏫 ${escH(code)}</span><span class="tl">👧 ${viewers}</span>
          <button class="md ${m}" title="ماذا ترى الطالبات في هذه الشريحة؟ (اضغطي للتبديل)">${MODES[m]}</button>
          <button class="rs" title="إظهار عدد إجابات كل خيار على السبورة">📊</button>
          <button class="ln" title="رمز الفصل ورابط الطالبات">🔗</button>`;
        chip.querySelector('.md').onclick = () => { ovr[Deck.cur] = NEXT[modeOf(Deck.cur)]; push(); paint(); toast(MODES[modeOf(Deck.cur)]); };
        chip.querySelector('.rs').onclick = () => { showRes = !showRes; document.body.classList.toggle('sy-res', showRes); toast(showRes ? '📊 عرض نتائج الخيارات' : '🙈 إخفاء نتائج الخيارات'); };
        chip.querySelector('.ln').onclick = links;
      };

      /* إجابات الطالبات للشريحة الحالية فقط */
      function listen(){
        ansOff && ansOff(); ideaOff && ideaOff(); ansOff = ideaOff = null; tally.textContent = '';
        if (!ready) return;
        const i = Deck.cur, sl = SLIDES[i], el = Deck.els[i];
        $$('.sy-vc', el).forEach(x => x.remove());
        if (['mcq', 'tf', 'challenge', 'gpt'].includes(sl.type)){
          const r = ref.child('answers/' + i);
          const cb = r.on('value', snap => {
            const all = []; snap.forEach(c => { all.push(c.val() || {}); });
            /* ملخص لكل مجموعة: أيقونتها + الصحيحة/عدد الإجابات */
            const byG = {}; const addG = (g, ok) => { const k = TEAMS[g] ? g : -1; const o = byG[k] || (byG[k] = { n: 0, ok: 0 }); o.n++; if (ok) o.ok++; };
            const sumG = () => Object.keys(byG).sort((a, b) => a - b).map(k => `${TEAMS[k] ? TEAMS[k].i : '👧'} ${byG[k].ok}/${byG[k].n}`).join('  ');
            const ic = g => TEAMS[g] ? TEAMS[g].i : '👧';
            if (sl.type === 'mcq'){
              const per = sl.options.map(() => ''); let ok = 0;
              all.forEach(a => { if (a.mcq){ per[a.mcq.c] = (per[a.mcq.c] || '') + ic(a.mcq.g); addG(a.mcq.g, a.mcq.ok); if (a.mcq.ok) ok++; } });
              $$('.opt', el).forEach((o, k) => { let b = $('.sy-vc', o); if (!b){ b = document.createElement('b'); b.className = 'sy-vc'; o.appendChild(b); } b.textContent = per[k] || '0'; });
              tally.textContent = all.length ? `✍️ ${all.length} أجابت • ✅ ${ok} صحيحة • ${sumG()}` : '⏳ بانتظار إجابات الطالبات…';
            } else if (sl.type === 'gpt'){
              const data = {}; const Q = q => data[q] || (data[q] = { a: [], r: [] });
              all.forEach(a => Object.keys(a).forEach(k => { const v = a[k] || {}; const q = +k.slice(1);
                if (k[0] === 'g'){ Q(q).a.push({ c: v.c | 0, ok: !!v.ok, g: v.g }); addG(v.g, v.ok); }
                else if (k[0] === 'r' && v.t) Q(q).r.push({ t: String(v.t), g: v.g }); }));
              Deck.ctx[i].remote && Deck.ctx[i].remote(data);
              tally.textContent = all.length ? `💬 ${all.length} طالبة أجابت • ${sumG()}` : '⏳ بانتظار إجابات الطالبات…';
            } else if (sl.type === 'tf'){
              let n = 0, ok = 0; all.forEach(a => Object.keys(a).forEach(k => { if (k.startsWith('tf')){ const v = a[k], good = typeof v === 'object' ? !!(v && v.ok) : !!v; n++; if (good) ok++; addG(v && v.g, good); } }));
              tally.textContent = all.length ? `✍️ ${all.length} طالبة • ✅ ${n ? Math.round(ok / n * 100) : 0}% صحيحة • ${sumG()}` : '⏳ بانتظار إجابات الطالبات…';
            } else {
              const done = all.filter(a => a.ch); done.forEach(a => addG(a.ch.g, a.ch.pts === a.ch.n)); const avg = done.length ? (done.reduce((t, a) => t + a.ch.pts, 0) / done.length).toFixed(1) : 0;
              tally.textContent = done.length ? `🏁 ${done.length} أنهت التحدي • متوسط النقاط ${avg} من ${sl.items.length} • ${sumG()}` : '⏳ بانتظار الطالبات…';
            }
          });
          ansOff = () => r.off('value', cb);
        }
        if (sl.type === 'brainstorm' || sl.type === 'kwl'){
          const r = ref.child('ideas/' + i), ctx = Deck.ctx[i], got = seen[i] || (seen[i] = new Set());
          const cb = r.on('child_added', c => { if (got.has(c.key)) return; got.add(c.key); const v = c.val() || {}; if (!v.t) return;
            if (sl.type === 'kwl'){ ctx.addKwl && ctx.addKwl(v.c | 0, v.t, v.g); } else if (ctx.addIdea) ctx.addIdea(v.t); });
          ideaOff = () => r.off('child_added', cb);
          tally.textContent = sl.type === 'kwl' ? '📋 ما تكتبه الطالبات يظهر في الجدول مباشرة' : '💭 أفكار الطالبات تظهر هنا مباشرة';
        }
      }

      function links(){
        const u = `${baseUrl()}?room=${code}`;
        const ov = overlay(`<div class="big">🔗</div><h2>رمز الفصل</h2><div class="code">${escH(code)}</div>
          <p>تكتبه الطالبات عند فتح العرض، أو أرسلي لهن الرابط المباشر:</p>
          <div class="lnk"><b>👧 رابط الطالبات</b><code>${escH(u)}</code><button class="cp">نسخ</button></div>
          <div class="row"><button class="warn clr">🗑️ مسح الإجابات (لحصة جديدة)</button><button class="warn out">🚪 تسجيل الخروج</button><button class="ghost x">إغلاق</button></div>`, true);
        ov.querySelector('.cp').onclick = () => copy(u);
        ov.querySelector('.clr').onclick = () => { if (!confirm('مسح جميع إجابات وأفكار الطالبات في هذا العرض؟')) return;
          Promise.all([ref.child('answers').remove(), ref.child('ideas').remove()]).then(() => { toast('🗑️ تم مسح الإجابات'); ov.remove(); location.reload(); }); };
        ov.querySelector('.out').onclick = () => { db.ref(`staff/${code}/${uid}`).remove().catch(() => {}).then(() => { store.set(''); location.reload(); }); };
        ov.querySelector('.x').onclick = () => ov.remove();
      }

      const begin = name => {
        ready = true;
        if (name){ const sp = $('.title-wrap .meta span'); if (sp) sp.textContent = '👩‍🏫 ' + name; }
        vOff = ref.child('viewers').on('value', vs => { viewers = vs.numChildren(); paint(); });
        paint(); listen();
        toast('✔ متصلة: الطالبات يتبعن عرضكِ الآن');
      };
      /* تجربة الدخول: إن قبلت قاعدة البيانات الكتابة فالجهاز مسجّل مسبقًا */
      const tryCode = c => { code = c; ref = db.ref(`sessions/${code}/${DECK}`); ready = true;
        return push().then(() => true, () => { ready = false; return false; }); };

      const loginForm = msg => {
        const ov = overlay(`<div class="big">👩‍🏫</div><h2>دخول المعلمة</h2><p>اكتبي رمزكِ ورقمكِ السري ليتبع جهاز كل طالبة عرضكِ</p>
          <input class="cd" inputmode="numeric" placeholder="رمز المعلمة" value="${escH(store.get())}"><input type="password" class="pw" inputmode="numeric" placeholder="الرقم السري">
          <p class="err">${msg || ''}</p><div class="row"><button class="in">دخول</button><button class="ghost no">عرض بدون مزامنة</button></div>`);
        const err = ov.querySelector('.err');
        const tryIn = async () => {
          const c = clean(ov.querySelector('.cd').value), pin = ov.querySelector('.pw').value.trim();
          if (!c || !pin){ err.textContent = 'اكتبي الرمز والرقم السري'; return; }
          err.textContent = '…';
          const name = await checkCode(c);
          if (!name){ err.textContent = 'الرمز غير مسجّل، أو ليست لديكِ صلاحية هذا العرض'; return; }
          try { await db.ref(`staff/${c}/${uid}`).set(pin); } catch (e) { err.textContent = 'الرقم السري غير صحيح'; return; }
          if (!(await tryCode(c))){ err.textContent = 'تعذّر الاتصال، حاولي مرة أخرى'; return; }
          store.set(c); ov.remove(); begin(name);
        };
        ov.querySelector('.in').onclick = tryIn;
        ov.querySelector('.pw').addEventListener('keydown', e => { if (e.key === 'Enter') tryIn(); });
        ov.querySelector('.no').onclick = () => { ov.remove(); off(); };
        (store.get() ? ov.querySelector('.pw') : ov.querySelector('.cd')).focus();
      };

      const saved = clean(store.get());
      if (saved) tryCode(saved).then(ok => ok ? checkCode(saved).then(begin) : loginForm());
      else loginForm();
    }

    /* ===================== الطالبة ===================== */
    function student(){
      const uid = auth.currentUser.uid;
      let ref = null, state = { slide: 0, mode: null }, applying = false, ready = false, lastClap = null, lastKey = '';

      /* شاشة «تابعي الشرح» */
      const watch = document.createElement('div'); watch.id = 'syWatch';
      watch.innerHTML = '<div class="wc"><span class="eyes">👀</span><h2>تابعي الشرح مع المعلمة</h2><p>انظري إلى السبورة وأنصتي جيدًا… ستشاركين بعد قليل ✍️</p><span class="tt"></span></div>';
      stage.appendChild(watch);

      /* إرسال الإجابة: أول محاولة فقط (تمنعها قواعد قاعدة البيانات من التكرار) */
      window.SYNC_REPORT = (kind, d) => {
        if (!ref) return;
        const i = Deck.cur, a = ref.child(`answers/${i}/${uid}`);
        const g = team();
        if (kind === 'mcq') a.child('mcq').set({ c: d.c, ok: !!d.ok, g }).catch(() => {});
        else if (kind === 'tf') a.child('tf' + d.i).set({ ok: !!d.ok, g }).catch(() => {});
        else if (kind === 'gpt') a.child('g' + (d.g | 0)).set({ c: d.c | 0, ok: !!d.ok, g }).catch(() => {});
        else if (kind === 'gptr') a.child('r' + (d.g | 0)).set({ t: String(d.t).slice(0, 80), g }).catch(() => {});
        else if (kind === 'ch') a.child('ch').set({ pts: d.pts | 0, n: d.n | 0, g }).catch(() => {});
        else if (kind === 'idea') ref.child('ideas/' + i).push({ t: String(d.t).slice(0, 80), g: team() }).catch(() => {});
        else if (kind === 'kwl') ref.child('ideas/' + i).push({ t: String(d.t).slice(0, 80), c: d.c | 0, g: team() }).catch(() => {});
      };

      /* 👥 مجموعة الطالبة: تختارها في كل عرض بعد دخول الغرفة (تبقى عند إعادة تحميل الصفحة فقط، وتغيّرها من زر المجموعة في الشريط) */
      let room = '';
      const TK = () => 'sy-team-' + room;
      const team = () => { const v = window.SY_TEAM; return (typeof v === 'number' && TEAMS[v]) ? v : -1; };
      const setTeam = g => { window.SY_TEAM = g; try { sessionStorage.setItem(TK(), String(g)); } catch (e) {}
        dispatchEvent(new Event('sy-team')); if (ready) apply(); };
      const chooseTeam = () => {
        const ov = overlay(`<div class="big">👥</div><h2>اختاري مجموعتكِ</h2><p>اضغطي على اسم مجموعتكِ</p>
          <div class="sy-teams">${TEAMS.map((t, k) => `<button data-k="${k}" style="--c:${t.c}">${t.i} ${escH(t.n)}</button>`).join('')}</div>`);
        ov.querySelectorAll('.sy-teams button').forEach(b => b.onclick = () => { setTeam(+b.dataset.k); ov.remove(); toast(`${TEAMS[+b.dataset.k].i} أهلًا بكِ في ${TEAMS[+b.dataset.k].n}`); });
      };

      Deck.go = function(n, first){ if (!applying && ready) return; _go(n, first); };
      const apply = () => {
        applying = true; _go(state.slide); applying = false;
        const m = state.mode || defMode(state.slide), sl = SLIDES[state.slide] || {};
        const t = plain(sl.title); watch.querySelector('.tt').textContent = t ? '📖 ' + t : ''; watch.querySelector('.tt').style.display = t ? '' : 'none';
        watch.classList.toggle('on', m === 'watch');
        const key = state.slide + m;
        if (ready && key !== lastKey){ if (m === 'answer') toast('✍️ دوركِ! أجيبي على جهازكِ'); else if (m === 'read') toast('📖 اقرئي الشريحة على جهازكِ'); }
        lastKey = key;
        const g = team();
        chip.innerHTML = `<i class="dot"></i><span>${{ answer: '✍️ أجيبي الآن', read: '📖 اقرئي', watch: '👀 تابعي المعلمة' }[m]}</span><span class="tl">${state.slide + 1}</span>
          <button class="tm" title="تغيير المجموعة">${g >= 0 ? TEAMS[g].i + ' ' + escH(TEAMS[g].n) : '👥 اختاري مجموعتكِ'}</button>`;
        chip.querySelector('.tm').onclick = chooseTeam;
      };

      const join = r0 => {
        room = r0; ref = db.ref(`sessions/${room}/${DECK}`);
        try { const v = sessionStorage.getItem(TK()); if (v !== null && TEAMS[+v]) window.SY_TEAM = +v; } catch (e) {}
        window.SY_RO = true; document.body.classList.add('sy-ro');   // النقاط تظهر للطالبات للعرض فقط
        if (team() < 0) chooseTeam(); else dispatchEvent(new Event('sy-team'));
        const me = ref.child('viewers/' + uid);
        db.ref('.info/connected').on('value', s => { if (s.val()){ me.onDisconnect().remove(); me.set(SV.TIMESTAMP).catch(() => {}); } });
        ref.child('state').on('value', s => {
          const v = s.val() || {};
          state.slide = Math.max(0, Math.min(Deck.els.length - 1, v.slide | 0)); state.mode = v.mode || null;
          if (Array.isArray(v.teams) && v.teams.length === TEAMS.length){ Teams.sc = v.teams.map(x => x | 0); Teams.render(); }
          apply(); ready = true;
          if (v.clap && lastClap !== null && v.clap !== lastClap) _clap();
          lastClap = v.clap || 0;
        }, () => off('⚠️ لا توجد صلاحية لهذا الفصل'));
      };

      const ask = msg => {
        const ov = overlay(`<div class="big">👋</div><h2>انضمي إلى عرض المعلمة</h2><p>اكتبي رمز الفصل الظاهر على السبورة</p>
          <input class="cd" inputmode="numeric" placeholder="رمز الفصل"><p class="err">${msg || ''}</p><div class="row"><button class="in">انضمي 🚀</button></div>`);
        const err = ov.querySelector('.err');
        const go = async () => { const c = clean(ov.querySelector('.cd').value); if (!c) return; err.textContent = '…';
          if (!(await checkCode(c))){ err.textContent = 'رمز الفصل غير صحيح'; return; }
          store.set(c); ov.remove(); join(c); toast('🎉 انضممتِ إلى عرض المعلمة'); };
        ov.querySelector('.in').onclick = go;
        ov.querySelector('.cd').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        ov.querySelector('.cd').focus();
      };

      const fromUrl = clean(qs.get('room')), saved = clean(store.get()), r1 = fromUrl || saved;
      if (r1) checkCode(r1).then(ok => { if (ok){ store.set(r1); join(r1); } else { store.set(''); ask(fromUrl ? 'رمز الفصل في الرابط غير صحيح' : ''); } });
      else ask();
    }
  }
})();
