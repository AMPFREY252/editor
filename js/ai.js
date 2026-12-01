/* =========================================================
   STRATENET DOCS — ai.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Stratenet AI — 100% offline TEMPLATE AI (no API key, no internet).
   Powers the AI panel in editor-document.html:
   [AI Write] [Fix Grammar] [Summarize] [Translate Luganda]
   ========================================================= */

window.SN = window.SN || {};

SN.ai = (function () {
  'use strict';

  /* ---------------- shared helpers ---------------- */
  function esc(s) { return SN.esc ? SN.esc(s) : String(s == null ? '' : s); }
  function paras(text) {
    return String(text || '').split(/\n{2,}/).map(function (p) {
      p = p.trim(); return p ? '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>' : '';
    }).join('');
  }
  function sentences(text) {
    return String(text || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [];
  }
  function titleCase(s) {
    return String(s || '').replace(/\w\S*/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1); });
  }

  /* ================= FIX GRAMMAR (rule-based) ================= */
  var MISSPELL = {
    teh: 'the', recieve: 'receive', recieved: 'received', seperate: 'separate', seperated: 'separated',
    definately: 'definitely', occurence: 'occurrence', adress: 'address', becuase: 'because',
    alot: 'a lot', thier: 'their', wich: 'which', writen: 'written', tommorow: 'tomorrow',
    tommorrow: 'tomorrow', untill: 'until', beleive: 'believe', acheive: 'achieve',
    buisness: 'business', calender: 'calendar', enviroment: 'environment', existance: 'existence',
    goverment: 'government', independant: 'independent', knowlege: 'knowledge',
    maintainance: 'maintenance', neccessary: 'necessary', occassion: 'occasion',
    posession: 'possession', prefered: 'preferred', publically: 'publicly', realy: 'really',
    refered: 'referred', relevent: 'relevant', succesful: 'successful', suprise: 'surprise',
    tendancy: 'tendency', truely: 'truly', wierd: 'weird', grammer: 'grammar', basicly: 'basically',
    commited: 'committed', diffrent: 'different', greatful: 'grateful', happend: 'happened',
    proffesional: 'professional', similiar: 'similar', succes: 'success'
  };
  var CONTRACTIONS = {
    dont: "don't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't",
    werent: "weren't", hasnt: "hasn't", havent: "haven't", didnt: "didn't", doesnt: "doesn't",
    couldnt: "couldn't", shouldnt: "shouldn't", wouldnt: "wouldn't", im: "I'm", ive: "I've",
    youre: "you're", theyre: "they're", thats: "that's", whats: "what's", lets: "let's",
    hes: "he's", shes: "she's", theres: "there's", weve: "we've", ill: "I'll", id: "I'd"
  };
  function fixWord(w, lookup) {
    var low = w.toLowerCase();
    var fixed = lookup[low];
    if (!fixed) return w;
    if (/^[A-Z]/.test(w)) fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
    return fixed;
  }
  function fixGrammar(text) {
    var t = String(text || '').trim();
    if (!t) return { text: '', changed: 0 };
    var orig = t, changes = 0;
    t = t.replace(/[ \t]{2,}/g, ' ');
    t = t.replace(/ +([,.!?;:])/g, '$1');                       /* no space before punctuation */
    t = t.replace(/([,.!?;:])(?=[A-Za-z])/g, '$1 ');            /* space after punctuation */
    t = t.replace(/\b([A-Za-z']+)\b/g, function (w) {
      var f = fixWord(fixWord(w, MISSPELL), CONTRACTIONS);
      if (f !== w) changes++;
      return f;
    });
    t = t.replace(/(^|[\s(])i([\s,.!?'’])/g, '$1I$2');           /* lonely i -> I */
    t = t.replace(/(^|[.!?]\s+)([a-z])/g, function (m, a, b) { changes++; return a + b.toUpperCase(); });
    t = t.trim();
    if (t && !/[.!?]$/.test(t)) { t += '.'; changes++; }
    return { text: t, changed: t === orig ? 0 : Math.max(changes, 1) };
  }

  /* ================= SUMMARIZE (extractive) ================= */
  var STOP = ('a,an,the,and,or,but,if,then,of,to,in,on,at,for,with,by,from,as,is,are,was,were,be,been,' +
    'being,it,its,this,that,these,those,i,you,he,she,we,they,them,his,her,their,our,my,your,me,us,' +
    'will,would,can,could,should,shall,may,might,do,does,did,have,has,had,not,no,so,than,too,very,' +
    'also,just,about,into,over,after,before,while,when,where,which,who,whom,what,there,here,more,' +
    'most,other,some,such,only,own,same,been,being,very,much,many,any,each,every,because,however').split(',');
  function summarize(text, maxSentences) {
    var sents = sentences(text).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.split(' ').length > 3; });
    if (sents.length <= 2) return { bullets: sents, paragraph: sents.join(' ') };
    var freq = {};
    String(text).toLowerCase().replace(/[^a-z'\s-]/g, ' ').split(/\s+/).forEach(function (w) {
      w = w.replace(/^['-]+|['-]+$/g, '');
      if (!w || STOP.indexOf(w) !== -1 || w.length < 3) return;
      freq[w] = (freq[w] || 0) + 1;
    });
    var scored = sents.map(function (s, idx) {
      var ws = s.toLowerCase().replace(/[^a-z'\s-]/g, ' ').split(/\s+/).filter(Boolean);
      var score = 0;
      ws.forEach(function (w) { w = w.replace(/^['-]+|['-]+$/g, ''); if (freq[w]) score += freq[w]; });
      score = score / Math.pow(ws.length || 1, 0.6);
      if (idx === 0) score *= 1.25;                       /* the lead sentence matters */
      return { s: s, score: score, idx: idx };
    });
    var n = Math.max(2, Math.min(maxSentences || Math.ceil(sents.length * 0.3), 6));
    var top = scored.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, n)
      .sort(function (a, b) { return a.idx - b.idx; });
    return { bullets: top.map(function (x) { return x.s; }), paragraph: top.map(function (x) { return x.s; }).join(' ') };
  }

  /* ================= TRANSLATE LUGANDA (template dictionary) ================= */
  var LUG_PHRASES = {
    'good morning': 'Wasuze otya nno',
    'good afternoon': 'Wasuze otya nno',
    'good evening': 'Osiibye otya nno',
    'good night': 'Osiibye otya nno',
    'how are you': 'Oli otya',
    'i am fine': 'Bulungi',
    'thank you very much': 'Weebale nnyo',
    'thank you': 'Weebale',
    'thank': 'Weebale',
    'goodbye': 'Weeraba',
    'bye bye': 'Weeraba',
    'how much': 'Omuwendo ki',
    'what is your name': 'Erinnya lyo ki',
    'i love you': 'Nkwagala',
    'come here': 'Jangu wano',
    'let us go': 'Tugende',
    'well done': 'Wamanyi',
    'see you': 'Tulabalaba',
    'please': 'Mwattu',
    'excuse me': 'Nsonyiwa'
  };
  var LUG_WORDS = {
    hello: 'Oli otya', hi: 'Oli otya', yes: 'Ye', no: 'Nedda', ok: 'Kale', okay: 'Kale',
    water: 'amazzi', food: 'emmere', milk: 'amata', tea: 'chaai', bread: 'omugati',
    man: 'musajja', woman: 'mukyala', boy: 'omwana omulenzi', girl: 'omwana omuwala',
    child: 'omwana', children: 'abaana', friend: 'mukwano', friends: 'bemukwano', people: 'abantu',
    person: 'omuntu', school: 'essomero', book: 'ekitabo', books: 'ebitabo', pen: 'ekapi',
    work: 'emirimu', job: 'emirimu', money: 'sente', market: 'akatale', home: 'eka',
    house: 'ennyumba', mother: 'maama', father: 'taata', brother: 'muto wange',
    sister: 'mwatto wange', god: 'Katonda', name: 'erinnya', today: 'leero',
    tomorrow: 'enkya', yesterday: 'eddo', now: 'kati', day: 'olunaku', night: 'ekiro',
    month: 'omwezi', year: 'omwaka', time: 'sawa', sun: 'enjuba', rain: 'enkuba',
    come: 'jangu', go: 'genda', eat: 'lya', drink: 'nywa', sleep: 'webaka',
    want: 'njagala', need: 'njetaaga', know: 'manyi', understand: 'tegeera',
    big: 'kinene', small: 'kitono', new: 'kipya', good: 'bulungi', bad: 'bubi',
    white: 'eeru', red: 'myufu', one: 'emu', two: 'bbiri', three: 'ssatu',
    four: 'nya', five: 'ttaano', six: 'mukaaga', seven: 'musanvu', eight: 'mwattu',
    nine: 'kenda', ten: 'kkumi', hundred: 'kikumi', teacher: 'omusomesa',
    student: 'omuyizi', doctor: 'omusawo', hospital: 'eddwaliro', church: 'ekkanisa',
    office: 'ofisi', car: 'emmotoka', phone: 'essimu', help: 'obuyambi',
    love: 'okwagala', peace: 'emirembe', truth: 'amazima', word: 'ekigambo',
    words: 'ebigambo', letter: 'kagaati', message: 'obubaka',
    meeting: 'okusanjufu', question: 'kibuuzo', answer: 'ddamu', problem: 'kizibu',
    i: 'nze', you: 'ggwe', we: 'ffe', they: 'bo', why: 'lwaki', this: 'kino',
    that: 'ekyo', here: 'wano', there: 'yo', and: 'ne', with: 'ne', all: 'byona'
  };

  function translateLuganda(text) {
    var t = String(text || '').trim();
    if (!t) return { text: '', matched: 0 };
    var low = t.toLowerCase();
    var matched = 0, out = low, k;
    Object.keys(LUG_PHRASES).forEach(function (p) {
      var re = new RegExp('\\b' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
      if (re.test(out)) { out = out.replace(re, LUG_PHRASES[p]); matched++; }
    });
    out = out.replace(/\b([a-z']+)\b/g, function (w) {
      var rep = LUG_WORDS[w];
      if (rep) { matched++; return rep; }
      return w;
    });
    /* restore sentence capitalisation + keep original punctuation ends */
    out = out.replace(/(^|[.!?]\s+)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
    var tail = t.match(/[.!?]+$/);
    out = out.replace(/[,;:.!?]+$/, '') + (tail ? tail[0] : '.');
    return { text: out, matched: matched };
  }

  /* ================= AI WRITE (template generator) ================= */
  function write(prompt) {
    var p = String(prompt || '').trim();
    var q = p.toLowerCase();
    var topic = p ? titleCase(p).replace(/[.!?]+$/, '') : 'My Topic';
    var today = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

    /* ---------- formal / request letter ---------- */
    if (/\bletter\b|request|application|leave|resign|apolog|permission|recommend/.test(q)) {
      var body =
        '<p>I am writing to ' + esc(p.trim() || 'kindly make the following request') + '.</p>' +
        '<p>' + esc(topic) + ' is important to me and to those who depend on it. I have considered the matter carefully and I believe this request is reasonable and in the best interest of everyone involved. I would be grateful if it could be considered favourably.</p>' +
        '<p>Please let me know if you need any further information or documents from me. I am available at any time to discuss this further at your convenience.</p>' +
        '<p>Thank you for your time and consideration. I look forward to your positive response.</p>';
      return { title: 'Letter — ' + topic, html:
        '<p><i>' + esc(today) + '</i></p>' +
        '<p>To,<br>The Manager / Head of Office<br>[Organisation / Institution]<br>[Address]</p>' +
        '<p>Dear Sir / Madam,</p>' +
        '<p><b>RE: ' + esc(topic.toUpperCase()) + '</b></p>' + body +
        '<p>Yours faithfully,<br><br>________________________<br>[Your Name]<br>[Your Phone] · [Your Email]</p>' };
    }

    /* ---------- cover letter / job application ---------- */
    if (/cover letter|job|vacanc|employ|curriculum|cv\b|resume/.test(q)) {
      return { title: 'Application — ' + topic, html:
        '<p><i>' + esc(today) + '</i></p>' +
        '<p>Dear Hiring Manager,</p>' +
        '<p>I am writing to apply for the position advertised. With a strong background in ' + esc(topic) + ', I am confident that my skills, discipline and commitment make me a strong candidate for this role.</p>' +
        '<p>In my previous work I have demonstrated reliability, teamwork and the ability to deliver results under tight deadlines. I learn quickly, communicate clearly and always put the goals of the organisation first.</p>' +
        '<p>I have attached my CV for your review and would welcome the opportunity to discuss how I can contribute to your team. Thank you for considering my application.</p>' +
        '<p>Yours sincerely,<br><br>[Your Name]<br>[Your Phone] · [Your Email]</p>' };
    }

    /* ---------- report ---------- */
    if (/report|findings|survey|research|analysis|study/.test(q)) {
      return { title: 'Report — ' + topic, html:
        '<h2>1. Introduction</h2>' +
        '<p>This report presents the findings on ' + esc(topic.toLowerCase()) + '. It outlines the purpose of the exercise, the method used, the key findings and the recommendations that follow from them.</p>' +
        '<h2>2. Purpose</h2><p>The purpose of this report is to examine ' + esc(topic.toLowerCase()) + ' and provide clear, practical guidance for decision-making.</p>' +
        '<h2>3. Key Findings</h2>' +
        '<ul><li>The current situation shows both strengths that should be maintained and gaps that need urgent attention.</li>' +
        '<li>Stakeholders are willing to support improvements if communication and resources are provided.</li>' +
        '<li>Clear records and regular follow-up were identified as the biggest opportunities for improvement.</li></ul>' +
        '<h2>4. Recommendations</h2>' +
        '<ol><li>Set clear, measurable goals with timelines and responsible persons.</li><li>Improve record keeping and review progress every month.</li><li>Provide the necessary training and resources to those involved.</li></ol>' +
        '<h2>5. Conclusion</h2><p>With the recommendations above, ' + esc(topic.toLowerCase()) + ' can improve steadily and sustainably. Regular monitoring will keep the progress on track.</p>' };
    }

    /* ---------- proposal / business plan ---------- */
    if (/proposal|business plan|project|startup|budget/.test(q)) {
      return { title: 'Proposal — ' + topic, html:
        '<h2>Executive Summary</h2><p>This proposal outlines ' + esc(topic.toLowerCase()) + ', the problem it solves, and the resources required to make it succeed.</p>' +
        '<h2>The Problem</h2><p>Many people in our community face challenges around ' + esc(topic.toLowerCase()) + '. Existing solutions are costly, slow or simply unavailable.</p>' +
        '<h2>Our Solution</h2><p>We propose a practical, affordable approach: a clear plan, a committed team, and a step-by-step rollout that starts small and grows with demand.</p>' +
        '<h2>Budget Summary</h2><table><tbody>' +
        '<tr><td>Start-up costs (equipment, licensing)</td><td>UGX 2,000,000</td></tr>' +
        '<tr><td>Operations (first 3 months)</td><td>UGX 1,500,000</td></tr>' +
        '<tr><td>Marketing & outreach</td><td>UGX 500,000</td></tr>' +
        '<tr><td><b>Total</b></td><td><b>UGX 4,000,000</b></td></tr>' +
        '</tbody></table>' +
        '<h2>Timeline</h2><ol><li>Month 1 — set up and register the initiative.</li><li>Months 2–3 — launch and serve the first customers.</li><li>Month 6 — review, improve and expand.</li></ol>' +
        '<h2>Conclusion</h2><p>We respectfully request your support to bring ' + esc(topic.toLowerCase()) + ' to life. Together we can build something that lasts.</p>' };
    }

    /* ---------- meeting minutes ---------- */
    if (/minutes|agenda|meeting|attendance/.test(q)) {
      return { title: 'Minutes — ' + topic, html:
        '<p><i>' + esc(today) + '</i></p>' +
        '<p><b>Attendees:</b> [Chairperson], [Secretary], [Member 1], [Member 2], [Member 3]</p>' +
        '<p><b>Apologies:</b> [Names of absent members]</p>' +
        '<h2>1. Opening</h2><p>The meeting opened with a word of welcome from the Chairperson at [time].</p>' +
        '<h2>2. Review of Previous Minutes</h2><p>The minutes of the previous meeting were read and adopted as a true record.</p>' +
        '<h2>3. Matters Arising — ' + esc(topic) + '</h2><ul><li>Progress on the main agenda item was reviewed.</li><li>Outstanding tasks were reassigned with new deadlines.</li></ul>' +
        '<h2>4. Main Discussion</h2><p>Members discussed ' + esc(topic.toLowerCase()) + ' at length. Views were exchanged and the following resolutions were reached:</p>' +
        '<ol><li>The matter was adopted and a way forward agreed.</li><li>Responsibilities were shared among members.</li><li>The next review date was set.</li></ol>' +
        '<h2>5. Any Other Business</h2><p>No other business was raised.</p>' +
        '<h2>6. Closing</h2><p>The meeting closed at [time].</p>' +
        '<p><b>Minutes recorded by:</b> [Secretary] &nbsp;&nbsp; <b>Confirmed by:</b> [Chairperson]</p>' };
    }

    /* ---------- invoice / quotation ---------- */
    if (/invoice|receipt|quotation|quote|bill/.test(q)) {
      return { title: 'Invoice — ' + topic, html:
        '<p><i>' + esc(today) + '</i></p>' +
        '<p><b>From:</b> [Your Business Name]<br><b>To:</b> [Client Name]<br><b>Invoice No:</b> INV-001</p>' +
        '<table><thead><tr><th>Item</th><th>Qty</th><th>Price (UGX)</th><th>Total (UGX)</th></tr></thead><tbody>' +
        '<tr><td>' + esc(topic) + ' — item / service 1</td><td>1</td><td>100,000</td><td>100,000</td></tr>' +
        '<tr><td>' + esc(topic) + ' — item / service 2</td><td>2</td><td>50,000</td><td>100,000</td></tr>' +
        '<tr><td colspan="3"><b>Total Due</b></td><td><b>200,000</b></td></tr>' +
        '</tbody></table>' +
        '<p>Payment details: MTN MoMo / Airtel <b>0773252005</b> — Names: <b>STRATENET COMPUTING</b>. Thank you for your business.</p>' };
    }

    /* ---------- essay ---------- */
    if (/essay|discuss|argue|opinion/.test(q)) {
      return { title: 'Essay — ' + topic, html:
        '<h2>Introduction</h2><p>' + esc(topic) + ' is one of the most important subjects of our time. It touches everyday life, shapes opportunities and challenges the way we think. This essay examines its importance, the challenges it faces, and what can be done.</p>' +
        '<h2>Body</h2><p>Firstly, ' + esc(topic.toLowerCase()) + ' matters because it affects how people live, learn and work. Where it is handled well, communities grow stronger and more confident about the future.</p>' +
        '<p>Secondly, there are real challenges: limited resources, differing opinions and slow implementation. These obstacles, however, are not a reason to give up — they are a reason to plan better.</p>' +
        '<p>Thirdly, every challenge brings opportunity. With commitment, cooperation and clear goals, progress on ' + esc(topic.toLowerCase()) + ' is not only possible but achievable within a short time.</p>' +
        '<h2>Conclusion</h2><p>In conclusion, ' + esc(topic.toLowerCase()) + ' deserves serious attention from everyone — leaders, families and individuals. If we each play our part, the results will benefit us all.</p>' };
    }

    /* ---------- speech ---------- */
    if (/speech|welcome|farewell|graduation/.test(q)) {
      return { title: 'Speech — ' + topic, html:
        '<p>The Guest of Honour, distinguished guests, ladies and gentlemen — good morning.</p>' +
        '<p>It is my great honour to stand before you today and speak about ' + esc(topic.toLowerCase()) + '. This occasion marks an important milestone, and each one of you here has contributed to it.</p>' +
        '<p>We have worked hard, we have learned, and we have grown. There were challenges along the way, but today we celebrate how far we have come — and we look forward to what lies ahead.</p>' +
        '<p>To everyone who supported this journey — our families, teachers, friends and well-wishers — we say thank you. May we continue to make you proud.</p>' +
        '<p>Thank you, and may God bless you all.</p>' };
    }

    /* ---------- default: structured article ---------- */
    var kw = p.split(/\s+/).filter(function (w) { return w.length > 3; }).slice(0, 5);
    var kws = kw.length ? kw.map(esc).join(', ') : 'this subject';
    return { title: topic, html:
      '<h2>' + esc(topic) + '</h2>' +
      '<p>' + esc(topic) + ' is an important subject that deserves our full attention. In this piece we look at what it means, why it matters, and how to move forward with confidence. Key ideas include: ' + kws + '.</p>' +
      '<h2>Why it matters</h2><p>Understanding ' + esc(topic.toLowerCase()) + ' helps people make better decisions, save time and avoid costly mistakes. Whether at school, at work or at home, the benefits are practical and immediate.</p>' +
      '<h2>Key points</h2><ul>' +
      '<li><b>Start with a clear goal</b> — know exactly what success looks like before you begin.</li>' +
      '<li><b>Plan in small steps</b> — steady progress beats big, unplanned efforts.</li>' +
      '<li><b>Keep records</b> — what is written down can be measured, improved and celebrated.</li>' +
      '<li><b>Ask for help early</b> — a short conversation today can save weeks of trouble tomorrow.</li>' +
      '</ul>' +
      '<h2>Conclusion</h2><p>' + esc(topic) + ' rewards those who approach it with patience and consistency. Begin today, keep improving, and the results will follow.</p>' };
  }

  /* ---------------- public API ---------------- */
  return { write: write, fixGrammar: fixGrammar, summarize: summarize, translateLuganda: translateLuganda };
})();

/* =========================================================
   SN.aiPanel — right-side AI panel for editor-document.html ONLY.
   Injects its own topbar toggle button + sliding panel.
   ========================================================= */
window.SN = window.SN || {};

SN.aiPanel = (function () {
  'use strict';

  var MODES = {
    write:     { label: 'AI Write',          icon: 'bi-magic',          ph: "Describe what to write… e.g. 'a request letter for three days leave'" },
    grammar:   { label: 'Fix Grammar',       icon: 'bi-spellcheck',     ph: 'Paste text to fix — or leave empty to fix the whole document' },
    summarize: { label: 'Summarize',         icon: 'bi-text-paragraph', ph: 'Paste text to summarize — or leave empty to use the whole document' },
    lug:       { label: 'Translate Luganda', icon: 'bi-translate',      ph: 'Text to translate to Luganda — empty = whole document' }
  };
  var mode = 'write';
  var lastResult = null;

  function esc(s) { return SN.esc ? SN.esc(s) : String(s == null ? '' : s); }

  function docText() {
    var page = document.getElementById('docPage');
    return page ? (page.innerText || '') : '';
  }
  function selectionText() {
    var sel = window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed) {
      var t = String(sel);
      if (t.trim()) return t.trim();
    }
    return '';
  }
  function resultToPlain(mode, res) {
    if (mode === 'grammar') return res.text;
    if (mode === 'summarize') return 'Key points:\n- ' + res.bullets.join('\n- ') + '\n\n' + res.paragraph;
    if (mode === 'lug') return res.text;
    var d = document.createElement('div'); d.innerHTML = res.html; return (d.textContent || '').trim();
  }

  function generate() {
    var out = document.getElementById('aiOut');
    var input = document.getElementById('aiInput');
    var btn = document.getElementById('aiGenerate');
    var promptText = (input.value || '').trim();
    var src;

    if (mode === 'write') {
      if (!promptText) { input.focus(); SN.toast('Tell Stratenet AI what to write', 'danger'); return; }
    } else {
      src = selectionText() || promptText || docText();
      if (!src.trim()) { SN.toast('Nothing to work with — write something first', 'danger'); return; }
    }

    btn.disabled = true;
    out.classList.remove('d-none');
    out.innerHTML = '<div class="ai-thinking"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span> Stratenet AI is thinking…</div>';

    /* small delay so the "thinking" state is visible (template AI is instant) */
    setTimeout(function () {
      var res;
      try {
        if (mode === 'write') res = SN.ai.write(promptText);
        else if (mode === 'grammar') res = SN.ai.fixGrammar(src);
        else if (mode === 'summarize') res = SN.ai.summarize(src);
        else res = SN.ai.translateLuganda(src);
      } catch (e) { res = null; }

      if (!res || !resultToPlain(mode, res)) {
        out.innerHTML = '<p class="ai-note"><i class="bi bi-x-circle"></i> Could not generate a result. Try different text.</p>';
        btn.disabled = false;
        return;
      }
      lastResult = res;
      out.innerHTML = renderResult(mode, res);
      document.getElementById('aiInsert').classList.remove('d-none');
      btn.disabled = false;
      if (SN.pay) SN.pay.log('Stratenet AI: ' + MODES[mode].label + (promptText ? ' — "' + promptText.slice(0, 60) + '"' : ''), 'ai');
    }, 900);
  }

  function renderResult(m, res) {
    if (m === 'grammar') {
      return '<p>' + esc(res.text).replace(/\n/g, '<br>') + '</p>' +
        '<p class="ai-note"><i class="bi bi-check2-circle"></i> ' + (res.changed ? res.changed + ' improvement' + (res.changed === 1 ? '' : 's') + ' applied.' : 'No grammar problems found — your text looks clean!') + '</p>';
    }
    if (m === 'summarize') {
      return '<h6 class="fw-bold">Key points</h6><ul>' + res.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
        '<h6 class="fw-bold mt-2">Summary</h6><p>' + esc(res.paragraph) + '</p>';
    }
    if (m === 'lug') {
      return '<p>' + esc(res.text) + '</p>' +
        '<p class="ai-note"><i class="bi bi-info-circle"></i> Approximate template translation — common words & phrases only (' + res.matched + ' matched).</p>';
    }
    return res.html; /* AI Write returns ready HTML */
  }

  function insertResult() {
    var page = document.getElementById('docPage');
    if (!page || !lastResult) return;
    var html;
    if (mode === 'write') html = lastResult.html;
    else if (mode === 'summarize') html = '<ul>' + lastResult.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul><p>' + esc(lastResult.paragraph) + '</p>';
    else html = '<p>' + esc(resultToPlain(mode, lastResult)).replace(/\n/g, '<br>') + '</p>';

    page.focus();
    var sel = window.getSelection();
    var inserted = false;
    if (sel && sel.rangeCount && page.contains(sel.anchorNode)) {
      try {
        var r = sel.getRangeAt(0);
        var tmp = document.createElement('div');
        tmp.innerHTML = html;
        var frag = r.cloneContents();
        r.deleteContents();
        var firstNode = tmp.firstChild;
        while (firstNode) {
          var next = firstNode.nextSibling;
          r.insertNode(firstNode);
          firstNode = next;
        }
        void frag;
        inserted = true;
      } catch (e) { inserted = false; }
    }
    if (!inserted) {
      page.insertAdjacentHTML('beforeend', '<hr>' + html);
    }
    page.dispatchEvent(new Event('input'));
    if (SN.editor && SN.editor.scheduleSave) SN.editor.scheduleSave(function () { return page.innerHTML; });
    SN.toast('Inserted into document ✓');
    document.getElementById('aiInsert').classList.add('d-none');
  }

  function setMode(m) {
    mode = m;
    document.querySelectorAll('#aiPanel .ai-mode-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ai-mode') === m);
    });
    document.getElementById('aiInput').placeholder = MODES[m].ph;
    document.getElementById('aiOut').classList.add('d-none');
    document.getElementById('aiInsert').classList.add('d-none');
  }

  function build() {
    var topbar = document.querySelector('.editor-topbar .container');
    if (topbar && !document.getElementById('aiToggleBtn')) {
      var b = document.createElement('button');
      b.className = 'btn btn-gold btn-lift flex-shrink-0';
      b.id = 'aiToggleBtn';
      b.title = 'Stratenet AI';
      b.innerHTML = '<i class="bi bi-stars"></i><span class="d-none d-md-inline ms-1">AI</span>';
      b.addEventListener('click', togglePanel);
      var ref = document.getElementById('exportBtn');
      if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref);
      else topbar.appendChild(b);
    }

    if (document.getElementById('aiPanel')) return;
    var panel = document.createElement('div');
    panel.id = 'aiPanel';
    var h = '<div class="ai-head"><span><i class="bi bi-stars me-2"></i>Stratenet AI</span>' +
      '<button type="button" id="aiClose" aria-label="Close AI panel">&times;</button></div>' +
      '<div class="ai-modes">';
    Object.keys(MODES).forEach(function (k) {
      h += '<button class="ai-mode-btn' + (k === 'write' ? ' active' : '') + '" data-ai-mode="' + k + '"><i class="bi ' + MODES[k].icon + '"></i> ' + MODES[k].label + '</button>';
    });
    h += '</div>';
    h += '<textarea id="aiInput" rows="3" placeholder="' + MODES.write.ph + '"></textarea>';
    h += '<button class="btn btn-gradient w-100 mt-2" id="aiGenerate"><i class="bi bi-stars me-1"></i> Generate</button>';
    h += '<div id="aiOut" class="ai-out d-none"></div>';
    h += '<button class="btn btn-gold w-100 mt-2 d-none" id="aiInsert"><i class="bi bi-box-arrow-in-down me-1"></i> Insert into document</button>';
    h += '<div class="ai-foot"><i class="bi bi-shield-check"></i> Runs 100% on your device — template AI, no internet needed.</div>';
    h += '<div class="ai-disabled d-none" id="aiDisabled"><i class="bi bi-slash-circle"></i> Stratenet AI is currently <b>disabled</b> by the administrator. Contact 0773252005 for help.</div>';
    panel.innerHTML = h;
    document.body.appendChild(panel);

    var backdrop = document.createElement('div');
    backdrop.id = 'aiBackdrop';
    backdrop.addEventListener('click', togglePanel);
    document.body.appendChild(backdrop);

    panel.addEventListener('click', function (e) {
      var mb = e.target.closest('[data-ai-mode]');
      if (mb) { setMode(mb.getAttribute('data-ai-mode')); return; }
      if (e.target.closest('#aiClose')) { togglePanel(); return; }
      if (e.target.closest('#aiGenerate')) { generate(); return; }
      if (e.target.closest('#aiInsert')) { insertResult(); return; }
    });
    document.getElementById('aiInput').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); generate(); }
    });
  }

  function togglePanel() {
    var panel = document.getElementById('aiPanel');
    var backdrop = document.getElementById('aiBackdrop');
    var open = panel.classList.toggle('open');
    backdrop.classList.toggle('show', open);
    if (open) {
      var enabled = SN.pay ? SN.pay.settings().aiEnabled !== false : true;
      document.getElementById('aiDisabled').classList.toggle('d-none', enabled);
      document.getElementById('aiGenerate').disabled = !enabled;
      document.getElementById('aiInput').disabled = !enabled;
    }
  }

  function init() {
    if (!document.getElementById('docPage')) return;   /* document editor only */
    build();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { toggle: togglePanel, setMode: setMode, generate: generate };
})();
/*END-AI*/
