const $ = id => document.getElementById(id), video = $('video');
let L = WORDS.en, quiet = false, look, running = false, fromFile = false, stream, wake, log = [], lastText = '';
let lastGood = 0, lastClock = -1, blind = null, blindAt = 0, tickAt = 0, darkSince = 0, pace = 150, looks = 0, startedAt = 0;

/* ---------- Settings ---------- */
const store = { get(k) { try { return localStorage.getItem('pipit-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('pipit-' + k, v); } catch {} } };
function setLanguage(code) {
  L = WORDS[code] || WORDS.en; document.documentElement.lang = code; $('lang').value = code; store.set('lang', code);
  for (const id of ['tagline', 'start', 'around', 'repeat', 'stop', 'warning', 'langLabel', 'talkLabel', 'moreLabel', 'clipLabel', 'pitLabel', 'save']) $(id).textContent = L.ui[id];
  $('talk').options[0].textContent = L.ui.quiet; $('talk').options[1].textContent = L.ui.normal;
}
function setTalk(v) { quiet = v === 'quiet'; $('talk').value = v; store.set('talk', v); }
setLanguage(store.get('lang') || (navigator.language.startsWith('ms') ? 'ms' : 'en')); setTalk(store.get('talk') || 'normal');
$('lang').onchange = e => setLanguage(e.target.value); $('talk').onchange = e => setTalk(e.target.value);

/* ---------- Sound and speech ---------- */
let audio;
function beep(freq, ms, volume, pan = 0) { // pan: -1 is left, 1 is right
  if (!audio || audio.state !== 'running') return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = freq; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000);
  o.connect(g);
  if (audio.createStereoPanner) { const p = audio.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan * 1.3)); g.connect(p).connect(audio.destination); } else g.connect(audio.destination);
  o.start(t); o.stop(t + ms / 1000);
}
function voice() {
  const all = speechSynthesis.getVoices();
  for (const want of L.voice) { const v = all.find(x => x.lang.replace('_', '-').toLowerCase().startsWith(want.toLowerCase())); if (v) return v; }
  return null;
}
let speakingUrgent = false;
function say(text, { urgent = false, type = 'alert', pan = 0 } = {}) {
  const s = window.speechSynthesis;
  if (s) {
    if (s.speaking && type === 'alert' && (!urgent || speakingUrgent)) return false; // let the current sentence finish
    s.cancel();
    const u = new SpeechSynthesisUtterance(text), v = voice();
    u.lang = v ? v.lang : L.voice[0]; if (v) u.voice = v; u.rate = 1.15;
    speakingUrgent = urgent; u.onend = u.onerror = () => { speakingUrgent = false; };
    s.speak(u);
  }
  if (type === 'alert') lastText = text;
  if (urgent && type === 'alert') { beep(1400, 150, .4, pan); if (navigator.vibrate) navigator.vibrate(200); }
  $('caption').textContent = text; $('caption').className = urgent ? 'urgent' : '';
  log.push([new Date().toISOString(), type, text, Math.round(pace)]);
  return true;
}

/* ---------- Optional pit detector trained in Teachable Machine ---------- */
let pit = null, pitRun = 0, pitAt = -1e9;
async function loadPit(url) {
  pit = null; if (!url) return;
  if (!window.tf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const base = url.endsWith('/') ? url : url + '/', meta = await (await fetch(base + 'metadata.json')).json();
  pit = { model: await tf.loadLayersModel(base + 'model.json'), labels: meta.labels };
}
function checkPit(now) {
  const scores = tf.tidy(() => {
    const img = tf.browser.fromPixels(video), [h, w] = img.shape, s = Math.min(h, w);
    return pit.model.predict(tf.image.resizeBilinear(img.slice([h - s, (w - s) >> 1, 0], [s, s, 3]), [224, 224]).div(127.5).sub(1).expandDims()).dataSync();
  });
  const i = scores.indexOf(Math.max(...scores));
  pitRun = pit.labels[i].toLowerCase() !== 'clear' && scores[i] > .9 ? pitRun + 1 : 0;
  if (pitRun < 3 || now - pitAt < 4000) return false;
  pitAt = look.lastAt = now; say(`${L.stop} ${L.pit}`, { urgent: true }); return true;
}

/* ---------- Start and stop ---------- */
async function start(file) {
  $('start').disabled = true; $('status').textContent = L.loading;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
  say(L.loading, { type: 'system' }); // speaking inside the tap unlocks sound on iPhone
  fromFile = !!file; stream = null;
  try {
    if (file) { video.srcObject = null; video.src = URL.createObjectURL(file); video.onended = () => { if (running) { stop(); say(L.finished, { type: 'system' }); } }; }
    else {
      if (!navigator.mediaDevices) throw new Error(L.needHttps);
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
        .catch(e => { throw e.name === 'NotAllowedError' ? new Error(L.denied) : e; });
      video.removeAttribute('src'); video.srcObject = stream;
    }
    await Detector.load();
    let note = ''; try { await loadPit($('pit').value.trim()); } catch { note = ' ' + L.pitFail; }
    await video.play();
    try { wake = await navigator.wakeLock.request('screen'); } catch {}
    look = new Lookout(); looks = 0; blind = null; darkSince = 0; lastClock = -1; pace = 150;
    running = true; startedAt = lastGood = performance.now();
    $('home').hidden = true; $('live').hidden = false; $('around').focus();
    say(L.running + note, { type: 'system' });
    loop();
  } catch (e) {
    if (stream) stream.getTracks().forEach(t => t.stop());
    $('status').textContent = `${L.failed} ${e.message}`; say(`${L.failed} ${e.message}`, { type: 'system' });
  }
  $('start').disabled = false;
}
function stop() {
  running = false; video.pause(); if (stream) stream.getTracks().forEach(t => t.stop());
  if (wake) { wake.release(); wake = null; }
  $('live').hidden = true; $('home').hidden = false; $('status').textContent = ''; $('start').focus();
  say(L.stopped, { type: 'system' });
}

/* ---------- Main loop ---------- */
async function loop() {
  let warnedSlow = false;
  while (running) {
    try {
      const live = fromFile || (stream.getVideoTracks()[0].readyState === 'live' && !stream.getVideoTracks()[0].muted);
      if (live && video.readyState >= 2 && video.currentTime !== lastClock) {
        lastClock = video.currentTime;
        const t0 = performance.now(), w = video.videoWidth, h = video.videoHeight, seen = await Detector.look(video, w, h, CFG.minScore);
        if (!running) return;
        const now = performance.now(); pace = pace * .8 + (now - t0) * .2; looks++;
        if (seen.light < 22 || seen.contrast < 7) darkSince = darkSince || now; else { darkSince = 0; lastGood = now; }
        if (!darkSince && blind) { blind = null; say(L.back, { type: 'system' }); }
        look.update(seen.boxes, w, h, now);
        if (!(pit && checkPit(now))) {
          const g = look.next(now, quiet);
          if (g && !say(phrase(g, L), { urgent: g.urgent, pan: g.pan })) look.spoken.delete(g.key); // not spoken, so try again
        }
        draw(w, h);
        $('stats').textContent = `${(1000 / Math.max(pace, 1)).toFixed(1)} looks a second`;
        if (!warnedSlow && looks === 12 && pace > 700) { warnedSlow = true; say(L.slow, { type: 'system' }); }
      }
    } catch (e) { console.error(e); }
    await new Promise(r => setTimeout(r, 15));
  }
}
function draw(w, h) {
  const c = $('overlay'), g = c.getContext('2d'); c.width = w; c.height = h; const k = Math.max(w, h) / 640;
  g.lineWidth = 4 * k; g.font = `700 ${20 * k}px Verdana, sans-serif`;
  for (const t of look.tracks) {
    if (t.hits < CFG.confirmHits) continue;
    const hot = performance.now() < (t.closingUntil || 0) || (t.metres !== null && t.metres < CFG.closeMetres), b = t.box;
    const label = `${L.names[t.cls][0]}${t.metres ? ' ' + t.metres.toFixed(1) + ' m' : ''}`, x = b.x0 * w, y = Math.max(26 * k, b.y0 * h);
    g.strokeStyle = g.fillStyle = hot ? '#ff6a55' : '#ffcf24'; g.strokeRect(x, b.y0 * h, (b.x1 - b.x0) * w, (b.y1 - b.y0) * h);
    g.fillRect(x, y - 26 * k, g.measureText(label).width + 12 * k, 26 * k); g.fillStyle = '#0f2a33'; g.fillText(label, x + 6 * k, y - 6 * k);
  }
}
// Silence must never be mistaken for safety: tick while seeing, and say so again and again when not.
setInterval(() => {
  if (!running) return;
  const now = performance.now(), limit = Math.max(2000, Math.min(4000, pace * 4));
  if (now - lastGood > limit) {
    if (!blind || now - blindAt > 5000) { blind = darkSince ? 'dark' : 'lost'; blindAt = now; beep(300, 500, .4); say(blind === 'dark' ? L.dark : L.lost, { urgent: true, type: 'system' }); }
  } else if (now - tickAt > 2500) { tickAt = now; beep(900, 40, .06); }
}, 250);

/* ---------- Buttons ---------- */
$('start').onclick = () => start();
$('clip').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) start(f); };
$('stop').onclick = stop;
$('repeat').onclick = () => say(lastText || L.none, { type: 'repeat' });
$('around').onclick = () => {
  if (blind) return say(blind === 'dark' ? L.dark : L.lost, { type: 'summary' });
  const g = look.groups(performance.now()).slice(0, 4);
  say(g.length ? g.map(x => phrase({ ...x, stop: false }, L)).join('. ') : L.nothing, { type: 'summary' });
};
$('save').onclick = () => {
  const csv = 'time,type,text,milliseconds per look\n' + log.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n'), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'pipit-test-log.csv'; a.click();
};
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !running) return;
  audio?.resume(); try { await video.play(); wake = await navigator.wakeLock.request('screen'); } catch {}
});
if (window.speechSynthesis) speechSynthesis.getVoices();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
