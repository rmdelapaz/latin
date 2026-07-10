/* reader.js — Latin pronunciation reader.

   Latin is the most tractable language in this course collection. Classical spelling is
   essentially phonemic, and — uniquely — STRESS IS FULLY COMPUTABLE. It needs no
   dictionary, no diacritic from the user, and no "assumed" hedge:

       1 syllable    stress it
       2 syllables   stress the penult
       3+            stress the penult if it is HEAVY, else the antepenult

   A syllable is heavy if its vowel is long (a macron), or it holds a diphthong, or a
   consonant closes it. The course text already writes macrons, so the length is there.

   Both pronunciations are supported, because the course teaches both:
     Classical      c always /k/, v = /w/, ae = /ae̯/, h pronounced, vowel length real
     Ecclesiastical Italianate: c before e/i = /tʃ/, v = /v/, ae = /e/, h silent, gn = /ɲ/

   No Latin voice exists. Two stand-ins are accepted and each needs its own respelling
   of the utterance (never the page):
     Italian  is Ecclesiastical Latin's own phonology — almost nothing to change.
     Spanish  fits Classical: five pure vowels, c = /k/, and Spanish <u> before a vowel
              is [w], which is exactly Classical <v>. So vīta -> uita.

   Exposes window.LatinReader. */
(function () {
    'use strict';

    /* ------------------------------------------------------------------
       Letters
       ------------------------------------------------------------------ */
    var LONG = 'āēīōūȳ';
    var SHORT = 'aeiouy';
    var VOWELS = LONG + SHORT;

    var UNMACRON = { 'ā': 'a', 'ē': 'e', 'ī': 'i', 'ō': 'o', 'ū': 'u', 'ȳ': 'y' };
    var isV = function (c) { return !!c && VOWELS.indexOf(c) >= 0; };
    var isLong = function (c) { return LONG.indexOf(c) >= 0; };
    var base = function (c) { return UNMACRON[c] || c; };

    /* A diphthong is two vowels in one nucleus. eu and ei are rare; ui appears in
       huic/cui. A macron on the first vowel breaks the pair (aër, not ae). */
    var DIPHTHONGS = ['ae', 'oe', 'au', 'eu', 'ei', 'ui'];

    /* Muta cum liquida: a stop plus l or r opens the next syllable rather than
       closing the previous one, which leaves the penult light. */
    var STOP = 'pbtdcgf';
    var LIQUID = 'lr';

    /* ------------------------------------------------------------------
       Tokenise into units. Digraphs are single consonants.
       ------------------------------------------------------------------ */
    function units(word) {
        var w = word.toLowerCase();
        var out = [];
        var i = 0;
        while (i < w.length) {
            var two = w.substr(i, 2);
            var nx = w[i + 2];

            /* qu and (after n) gu are single labiovelar consonants, not C+vowel. */
            if (two === 'qu' && isV(nx)) { out.push({ t: 'C', s: 'qu' }); i += 2; continue; }
            if (two === 'gu' && isV(nx) && w[i - 1] === 'n') { out.push({ t: 'C', s: 'gu' }); i += 2; continue; }
            if (two === 'ph' || two === 'th' || two === 'ch') { out.push({ t: 'C', s: two }); i += 2; continue; }

            if (isV(w[i])) {
                if (DIPHTHONGS.indexOf(two) >= 0 && !isLong(w[i]) && !isLong(w[i + 1])) {
                    out.push({ t: 'V', s: two, long: true, diph: true });
                    i += 2;
                    continue;
                }
                /* Consonantal i: between vowels, or word-initial before a vowel. */
                if (w[i] === 'i' && isV(w[i + 1]) && (i === 0 || isV(w[i - 1]))) {
                    out.push({ t: 'C', s: 'j' });
                    i += 1;
                    continue;
                }
                out.push({ t: 'V', s: w[i], long: isLong(w[i]), diph: false });
                i += 1;
                continue;
            }
            out.push({ t: 'C', s: w[i] });
            i += 1;
        }
        return out;
    }

    /* ------------------------------------------------------------------
       Syllabification
       ------------------------------------------------------------------ */
    function syllabify(us) {
        var nuclei = [];
        us.forEach(function (u, i) { if (u.t === 'V') nuclei.push(i); });
        if (!nuclei.length) return [us.map(function (_, i) { return i; })];

        var cuts = [];
        for (var k = 0; k + 1 < nuclei.length; k++) {
            var a = nuclei[k], b = nuclei[k + 1];
            var n = b - a - 1;
            if (n === 0) cuts.push(a + 1);                    // hiatus: de-us
            else if (n === 1) {
                /* x and z count as two consonants and always close the syllable. */
                var c = us[a + 1].s;
                cuts.push((c === 'x' || c === 'z') ? a + 2 : a + 1);
            } else if (n === 2) {
                var c1 = us[b - 2].s, c2 = us[b - 1].s;
                var mutaLiquida = c1.length === 1 && c2.length === 1 &&
                                  STOP.indexOf(c1) >= 0 && LIQUID.indexOf(c2) >= 0;
                cuts.push(mutaLiquida ? b - 2 : b - 1);
            } else {
                cuts.push(b - 1);                              // 3+: last consonant onsets
            }
        }
        var out = [], start = 0;
        cuts.forEach(function (cut) { out.push(rangeOf(start, cut)); start = cut; });
        out.push(rangeOf(start, us.length));
        return out.filter(function (s) { return s.length; });
    }

    function rangeOf(a, b) {
        var r = [];
        for (var i = a; i < b; i++) r.push(i);
        return r;
    }

    /* A syllable is heavy if it has a long vowel or a diphthong (heavy by nature) or a
       consonant after its nucleus (heavy by position). */
    function weigh(idx, us) {
        var nucleusAt = -1;
        idx.forEach(function (i) { if (us[i].t === 'V') nucleusAt = i; });
        if (nucleusAt < 0) return { heavy: false, why: '' };
        var u = us[nucleusAt];
        if (u.diph) return { heavy: true, why: 'diphthong' };
        if (u.long) return { heavy: true, why: 'long vowel' };
        var coda = idx[idx.length - 1] > nucleusAt;
        return coda ? { heavy: true, why: 'closed syllable' } : { heavy: false, why: 'open, short' };
    }

    /* ------------------------------------------------------------------
       Stress — the whole point
       ------------------------------------------------------------------ */
    function stressOf(sylls, us) {
        if (sylls.length === 1) return { at: 0, rule: 'monosyllable' };
        if (sylls.length === 2) return { at: 0, rule: 'disyllable: always the penult' };
        var penult = weigh(sylls[sylls.length - 2], us);
        if (penult.heavy) {
            return { at: sylls.length - 2, rule: 'penult is heavy (' + penult.why + ')' };
        }
        return { at: sylls.length - 3, rule: 'penult is light (' + penult.why + '), so the antepenult' };
    }

    /* ------------------------------------------------------------------
       Transcription
       ------------------------------------------------------------------ */
    var CLASSICAL_V = { a: 'a', e: 'ɛ', i: 'ɪ', o: 'ɔ', u: 'ʊ', y: 'ʏ' };
    var CLASSICAL_VL = { a: 'aː', e: 'eː', i: 'iː', o: 'oː', u: 'uː', y: 'yː' };
    var CLASSICAL_DIPH = { ae: 'ae̯', oe: 'oe̯', au: 'au̯', eu: 'eu̯', ei: 'ei̯', ui: 'ui̯' };

    var ECCL_V = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i' };
    var ECCL_DIPH = { ae: 'e', oe: 'e', au: 'au̯', eu: 'eu̯', ei: 'ei̯', ui: 'ui̯' };

    var FRONT = 'eiēī';

    function isFrontNext(us, i) {
        var n = us[i + 1];
        if (!n || n.t !== 'V') return false;
        if (n.diph) return n.s === 'ae' || n.s === 'oe';
        return FRONT.indexOf(n.s) >= 0;
    }

    /* The only lexical exception in Ecclesiastical Latin: <h> is silent everywhere
       except in mihi and nihil, where it is /k/ (michi, nichil in medieval spelling). */
    var H_IS_K = /^(mihi|nihil|nihilo|mihique)$/i;

    function consonantIPA(us, i, eccl, word) {
        var s = us[i].s;
        var nextV = isFrontNext(us, i);
        var nxt = us[i + 1];

        if (!eccl) {
            switch (s) {
                case 'c': return 'k';
                case 'g': return 'ɡ';
                case 'v': return 'w';
                case 'j': return 'j';
                case 'h': return 'h';
                case 'x': return 'ks';
                case 'z': return 'dz';
                case 'qu': return 'kʷ';
                case 'gu': return 'ɡʷ';
                case 'ph': return 'pʰ';
                case 'th': return 'tʰ';
                case 'ch': return 'kʰ';
                case 'r': return 'r';
                case 'n': return (nxt && (nxt.s === 'c' || nxt.s === 'g' || nxt.s === 'qu')) ? 'ŋ' : 'n';
                default: return s;
            }
        }
        switch (s) {
            case 'c': return nextV ? 'tʃ' : 'k';
            case 'g':
                if (nxt && nxt.s === 'n') return 'ɲ';        // gn -> /ɲ/, the n is absorbed
                return nextV ? 'dʒ' : 'ɡ';
            case 'n': return (us[i - 1] && us[i - 1].s === 'g') ? '' : 'n';
            case 'v': return 'v';
            case 'j': return 'j';
            case 'h': return H_IS_K.test(word) ? 'k' : '';     // silent, except mihi/nihil
            case 'x': return 'ks';
            case 'z': return 'dz';
            case 'qu': return 'kw';
            case 'gu': return 'ɡw';
            case 'ph': return 'f';
            case 'th': return 't';
            case 'ch': return 'k';
            case 's': return (nxt && nxt.s === 'c' && isFrontNext(us, i + 1)) ? 'ʃ' : 's';
            case 't':
                /* ti + vowel is /tsi/, unless preceded by s, t or x. */
                if (nxt && nxt.t === 'V' && base(nxt.s) === 'i' && us[i + 2] && us[i + 2].t === 'V') {
                    var p = us[i - 1] && us[i - 1].s;
                    if (p !== 's' && p !== 't' && p !== 'x') return 'ts';
                }
                return 't';
            default: return s;
        }
    }

    function transcribe(word, sylls, us, stress, eccl) {
        var out = [];
        /* sc before a front vowel is /ʃ/ in Ecclesiastical; the c is then absorbed. */
        var skip = {};
        if (eccl) {
            us.forEach(function (u, i) {
                if (u.s === 's' && us[i + 1] && us[i + 1].s === 'c' && isFrontNext(us, i + 1)) skip[i + 1] = true;
                if (u.s === 'g' && us[i + 1] && us[i + 1].s === 'n') skip[i + 1] = true;
            });
        }

        sylls.forEach(function (idx, si) {
            var piece = '';
            idx.forEach(function (i) {
                var u = us[i];
                if (u.t === 'V') {
                    if (u.diph) piece += (eccl ? ECCL_DIPH : CLASSICAL_DIPH)[u.s] || u.s;
                    else if (eccl) piece += ECCL_V[base(u.s)] || base(u.s);
                    else piece += (u.long ? CLASSICAL_VL : CLASSICAL_V)[base(u.s)] || base(u.s);
                } else {
                    if (skip[i]) return;
                    piece += consonantIPA(us, i, eccl, word);
                }
            });
            out.push((si === stress ? 'ˈ' : '') + piece);
        });
        /* A doubled consonant across a boundary is a real geminate: puel.la -> /lː/ */
        return out.join('.');
    }

    function sylTexts(word, sylls, us) {
        var pos = [], at = 0;
        us.forEach(function (u) { pos.push(at); at += u.s === 'j' ? 1 : u.s.length; });
        return sylls.map(function (idx) {
            var last = idx[idx.length - 1];
            return word.slice(pos[idx[0]], pos[last] + (us[last].s === 'j' ? 1 : us[last].s.length));
        });
    }

    function analyse(word, opts) {
        opts = opts || {};
        var eccl = !!opts.ecclesiastical;
        var us = units(word);
        if (!us.length) return null;

        var sylls = syllabify(us);
        var st = stressOf(sylls, us);

        return {
            word: word,
            syllables: sylTexts(word, sylls, us),
            weights: sylls.map(function (idx) { return weigh(idx, us); }),
            stressIndex: st.at,
            stressRule: st.rule,
            ipa: '/' + transcribe(word, sylls, us, st.at, eccl) + '/',
            hasMacron: /[āēīōūȳ]/.test(word.toLowerCase())
        };
    }

    /* ------------------------------------------------------------------
       Stand-in voices: rewrite the utterance, never the page
       ------------------------------------------------------------------ */
    function stripMacrons(t) {
        return t.replace(/[āăá]/g, 'a').replace(/[ēĕé]/g, 'e').replace(/[īĭí]/g, 'i')
                .replace(/[ōŏó]/g, 'o').replace(/[ūŭú]/g, 'u').replace(/[ȳy]/g, 'i');
    }

    var RESPELL = {
        /* Classical through a Spanish voice. Spanish <u> before a vowel is [w] — the
           Classical <v> — and <qu> swallows its u, so it must become <cu>. */
        'classical:es': function (t) {
            return stripMacrons(t.toLowerCase())
                .replace(/ae/g, 'ai').replace(/oe/g, 'oi')
                .replace(/ph/g, 'p').replace(/th/g, 't').replace(/ch/g, 'c')
                .replace(/qu/g, 'cu')
                .replace(/g(?=[ei])/g, 'gu')
                .replace(/c(?=[ei])/g, 'qu')
                .replace(/v/g, 'u')
                .replace(/ll/g, 'l')          // Spanish <ll> would be /ʝ/
                .replace(/h/g, 'j');          // Spanish <h> is silent; <j> is [x]~[h]
        },
        /* Classical through an Italian voice. Italian keeps <qu> = /kw/ and <ae> as two
           vowels, but softens c/g before front vowels, so those need <ch>/<gh>. */
        'classical:it': function (t) {
            return stripMacrons(t.toLowerCase())
                .replace(/ph/g, 'p').replace(/th/g, 't')
                .replace(/ch/g, 'c')
                .replace(/c(?=[ei])/g, 'ch')
                .replace(/g(?=[ei])/g, 'gh')
                .replace(/v/g, 'u');
        },
        /* Ecclesiastical through an Italian voice: it IS Italian phonology. */
        'ecclesiastical:it': function (t) {
            return stripMacrons(t.toLowerCase())
                .replace(/\bmihi\b/g, 'michi').replace(/\bnihil\b/g, 'nichil')
                .replace(/ae|oe/g, 'e')
                .replace(/ph/g, 'f').replace(/th/g, 't')
                .replace(/ti(?=[aeiou])/g, 'zi');
        },
        /* Ecclesiastical through a Spanish voice: the worst pairing. Spanish has /tʃ/
           for <ch> but no /dʒ/ at all, so <ge/gi> is approximated with <y>.

           Order matters. The blanket h-strip must run BEFORE <c> becomes <ch>, or it
           eats the digraph straight back out and caelum -> celum -> Spanish /selum/
           instead of /tʃelum/. Latin's own h-digraphs are consumed first. */
        'ecclesiastical:es': function (t) {
            return stripMacrons(t.toLowerCase())
                .replace(/\bmihi\b/g, 'mikhi').replace(/\bnihil\b/g, 'nikhil')
                .replace(/ae|oe/g, 'e')
                .replace(/ph/g, 'f').replace(/th/g, 't').replace(/ch/g, 'qu')
                .replace(/kh/g, 'qu')          // from the mihi/nihil respelling above
                .replace(/h/g, '')             // now safe: no h-digraph remains
                .replace(/c(?=[ei])/g, 'ch')   // /tʃ/
                .replace(/gn/g, 'ñ')
                .replace(/g(?=[ei])/g, 'y')
                .replace(/ll/g, 'l');
        }
    };

    function respell(text, dialect, voiceLang) {
        var fam = /^it/.test(voiceLang) ? 'it' : 'es';
        var fn = RESPELL[dialect + ':' + fam];
        return fn ? fn(text) : text;
    }

    /* ------------------------------------------------------------------
       Chunking (Chrome truncates utterances past ~15s)
       ------------------------------------------------------------------ */
    var MAX_CHARS = 180;

    function chunk(text) {
        var sentences = text.match(/[^\n.!?]*[.!?]+\s*|[^\n.!?]+|\n+/g) || [];
        var out = [];
        sentences.forEach(function (raw) {
            var s = raw.trim();
            if (!s) return;
            while (s.length > MAX_CHARS) {
                var cut = s.lastIndexOf(',', MAX_CHARS);
                if (cut < MAX_CHARS * 0.4) cut = s.lastIndexOf(' ', MAX_CHARS);
                if (cut <= 0) cut = MAX_CHARS;
                out.push(s.slice(0, cut + 1).trim());
                s = s.slice(cut + 1).trim();
            }
            if (s) out.push(s);
        });
        return out;
    }

    window.LatinReader = { analyse: analyse, respell: respell, chunk: chunk };

    /* ------------------------------------------------------------------
       Page wiring
       ------------------------------------------------------------------ */
    var WORD_RE = /[A-Za-zĀĒĪŌŪȲāēīōūȳ]+/g;

    function ready(fn) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
        else fn();
    }

    ready(function () {
        var input = document.getElementById('reader-input');
        if (!input) return;

        var voiceSel = document.getElementById('reader-voice');
        var dialectSel = document.getElementById('reader-dialect');
        var rate = document.getElementById('reader-rate');
        var rateOut = document.getElementById('reader-rate-value');
        var playBtn = document.getElementById('reader-play');
        var stopBtn = document.getElementById('reader-stop');
        var display = document.getElementById('reader-display');
        var tbody = document.getElementById('reader-analysis');
        var summary = document.getElementById('reader-summary');
        var unsupported = document.getElementById('reader-unsupported');
        var fallbackNote = document.getElementById('reader-fallback');

        var synth = window.speechSynthesis;
        var voices = [];
        var queue = [];

        if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
            unsupported.hidden = false;
            playBtn.disabled = true;
        }

        function langOf(v) { return v.lang.replace('_', '-').toLowerCase(); }
        function eccl() { return dialectSel.value === 'ecclesiastical'; }

        function loadVoices() {
            if (!synth) return;
            var all = synth.getVoices();
            /* Order by which stand-in suits the chosen dialect. */
            var prefer = eccl() ? ['it', 'es'] : ['es', 'it'];
            voices = [];
            prefer.forEach(function (p) {
                all.forEach(function (v) { if (langOf(v).indexOf(p) === 0 && voices.indexOf(v) < 0) voices.push(v); });
            });
            voiceSel.innerHTML = '';
            if (!voices.length) {
                unsupported.hidden = false;
                playBtn.disabled = true;
                fallbackNote.hidden = true;
                return;
            }
            unsupported.hidden = true;
            playBtn.disabled = false;
            voices.forEach(function (v, i) {
                var o = document.createElement('option');
                o.value = String(i);
                o.textContent = v.name + ' (' + v.lang + ')';
                voiceSel.appendChild(o);
            });
            updateFallbackNote();
        }

        function currentVoice() { return voices[Number(voiceSel.value)] || voices[0]; }

        function updateFallbackNote() {
            var v = currentVoice();
            if (!v) { fallbackNote.hidden = true; return; }
            var fam = /^it/.test(langOf(v)) ? 'Italian' : 'Spanish';
            var good = (eccl() && fam === 'Italian') || (!eccl() && fam === 'Spanish');
            fallbackNote.hidden = false;
            fallbackNote.className = 'reader-fallback' + (good ? '' : ' reader-fallback-weak');
            fallbackNote.innerHTML = '🗣️ <strong>No Latin voice exists</strong>, so a ' + fam +
                ' voice stands in and the text is quietly respelled before speaking (' +
                (eccl()
                    ? '<em>caelum</em> → <em>celum</em>'
                    : '<em>vīta</em> → <em>uita</em>, <em>quis</em> → <em>cuis</em>') +
                '). ' + (good
                    ? (eccl()
                        ? 'Italian <em>is</em> Ecclesiastical Latin\'s phonology, so this is a close match.'
                        : 'Spanish shares Classical\'s five pure vowels and its /k/ and /w/, so this is a close match.')
                    : '<strong>This pairing is a poor match</strong> — ' + (eccl()
                        ? 'Spanish has no /dʒ/ for <em>ge/gi</em>. Install an Italian voice for Ecclesiastical.'
                        : 'Italian softens <em>c</em> and <em>g</em> and drops <em>h</em>. Install a Spanish voice for Classical.'));
        }

        function utterance(text) {
            var v = currentVoice();
            var u = new SpeechSynthesisUtterance(respell(text, dialectSel.value, langOf(v)));
            u.voice = v; u.lang = v.lang; u.rate = Number(rate.value);
            return u;
        }

        function el(tag, cls, text) {
            var n = document.createElement(tag);
            if (cls) n.className = cls;
            if (text != null) n.textContent = text;
            return n;
        }

        function render() {
            var text = input.value;
            display.innerHTML = '';
            tbody.innerHTML = '';
            queue = chunk(text);

            queue.forEach(function (sentence, si) {
                var span = el('span', 'r-sentence');
                span.dataset.i = String(si);
                var last = 0, m;
                WORD_RE.lastIndex = 0;
                while ((m = WORD_RE.exec(sentence))) {
                    if (m.index > last) span.appendChild(document.createTextNode(sentence.slice(last, m.index)));
                    var w = el('span', 'r-word', m[0]);
                    span.appendChild(w);
                    last = m.index + m[0].length;
                }
                if (last < sentence.length) span.appendChild(document.createTextNode(sentence.slice(last)));
                display.appendChild(span);
                display.appendChild(document.createTextNode(' '));
            });

            var words = text.match(WORD_RE) || [];
            var seen = Object.create(null), rows = 0, noMacron = 0;
            words.forEach(function (w) {
                var key = w.toLowerCase();
                if (seen[key] || rows >= 80) return;
                seen[key] = true; rows++;

                var a = analyse(w, { ecclesiastical: eccl() });
                if (!a.hasMacron && a.syllables.length > 2) noMacron++;

                var tr = document.createElement('tr');
                tr.appendChild(el('td', null, w));

                var tdS = document.createElement('td');
                a.syllables.forEach(function (s, i) {
                    if (i) tdS.appendChild(document.createTextNode('·'));
                    var sp = el('span', i === a.stressIndex ? 'r-stress' : null, s);
                    sp.title = a.weights[i].heavy ? 'heavy (' + a.weights[i].why + ')' : 'light';
                    if (a.weights[i].heavy) sp.classList.add('r-heavy');
                    tdS.appendChild(sp);
                });
                tr.appendChild(tdS);

                tr.appendChild(el('td', 'r-ipa', a.ipa));
                tr.appendChild(el('td', 'r-rule', a.stressRule));
                tbody.appendChild(tr);
            });

            summary.textContent = queue.length + ' chunk' + (queue.length === 1 ? '' : 's') +
                ' · ' + words.length + ' words · ' + rows + ' analysed' +
                (noMacron ? ' · ' + noMacron + ' long word(s) without macrons — stress may be off' : '');
        }

        function clearMarks() {
            Array.prototype.forEach.call(display.querySelectorAll('.speaking-sentence'),
                function (e) { e.classList.remove('speaking-sentence'); });
        }

        function speakFrom(i) {
            if (i >= queue.length) { finish(); return; }
            var u = utterance(queue[i]);
            var sEl = display.querySelector('.r-sentence[data-i="' + i + '"]');
            clearMarks();
            if (sEl) sEl.classList.add('speaking-sentence');
            u.onend = function () { speakFrom(i + 1); };
            u.onerror = function () { finish(); };
            synth.speak(u);
        }

        function finish() {
            clearMarks();
            playBtn.textContent = '▶  Legere';
            stopBtn.disabled = true;
        }

        playBtn.addEventListener('click', function () {
            if (!queue.length || !voices.length) return;
            synth.cancel();
            playBtn.textContent = '⏸  Legendo…';
            stopBtn.disabled = false;
            speakFrom(0);
        });
        stopBtn.addEventListener('click', function () { synth.cancel(); finish(); });

        display.addEventListener('click', function (e) {
            var w = e.target.closest('.r-word');
            if (!w || !voices.length) return;
            synth.cancel(); finish();
            synth.speak(utterance(w.textContent));
        });

        input.addEventListener('input', render);
        dialectSel.addEventListener('change', function () { loadVoices(); render(); });
        voiceSel.addEventListener('change', updateFallbackNote);
        rate.addEventListener('input', function () { rateOut.textContent = Number(rate.value).toFixed(2) + '×'; });

        if (synth) {
            loadVoices();
            synth.addEventListener('voiceschanged', loadVoices);
        }
        rateOut.textContent = Number(rate.value).toFixed(2) + '×';
        render();
    });
})();
