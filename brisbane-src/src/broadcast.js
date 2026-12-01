// The original four playlists come from the game's own station table.
// This function is embedded into the game's fast-loading offline HTML.
// Real recordings stream from Wikimedia Commons (public domain); resolved URLs are remembered.
const URLS = {};
let LOCAL = null;
async function localIndex() { if (LOCAL) return LOCAL; try { const r = await fetch('radio/wm/index.json'); LOCAL = r.ok ? await r.json() : {}; } catch { LOCAL = {}; } return LOCAL; }
async function commonsURL(tr, signal) {
  if (URLS[tr.f]) return URLS[tr.f];
  const idx = await localIndex(); if (idx[tr.f]) return URLS[tr.f] = 'radio/wm/' + idx[tr.f] + '.mp3';
  try { const s = localStorage.getItem('wm:'+tr.f); if (s) return URLS[tr.f] = s; } catch {}
  const q = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=videoinfo&viprop=url|derivatives&titles=' + encodeURIComponent('File:' + tr.f);
  const d = await (await fetch(q, {signal})).json();
  const v = Object.values(d.query.pages)[0].videoinfo[0];
  const mp3 = /\.mp3$/i.test(tr.f) ? v.url.split('?')[0] : ((v.derivatives || []).find(x => /mpeg/.test(x.type)) || {}).src;
  if (!mp3) throw new Error('no mp3');
  try { localStorage.setItem('wm:'+tr.f, mp3); } catch {}
  return URLS[tr.f] = mp3;
}
export function makeBroadcast(engine, stations, currentSelection) {
  const context = engine.ctx;
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 95;
  const gain = context.createGain();
  gain.gain.value = 0.87;
  filter.connect(gain);
  gain.connect(engine.master);

  let revision = 0, fetching = null, busy = false;
  let selected = 0, source = null, startedAt = 0, isStandby = false;
  const positions = stations.map(station => ({
    index:station.list ? Math.floor(Math.random() * station.list.length) : 0, seconds:0
  }));
  let previousSession;
  function session(on) {
    try {
      const audioSession = navigator.audioSession;
      if (!audioSession) return;
      if (on && previousSession === undefined) {
        previousSession = audioSession.type;
        audioSession.type = 'playback';
      } else if (!on && previousSession !== undefined) {
        if (audioSession.type === 'playback') audioSession.type = previousSession;
        previousSession = undefined;
      }
    } catch { /* Some browsers select their own audio session. */ }
  }
  function unlock() {
    if (document.hidden) return;
    session(Boolean(selected));
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => {});
    }
  }
  function state(status) {
    const button = document.getElementById('bRadio');
    if (!button) return;
    button.dataset.playback = status;
    const label = (stations[selected]?.n || '电台') +
      (status === 'standby' ? ' · 备用演奏' : status === 'loading' ? ' · 正在调频' : '');
    button.title = label;
    button.setAttribute('aria-label', label + '，点按切台');
  }
  function stop() {
    if (!source) return;
    if (!isStandby && selected) positions[selected].seconds = Math.max(0, context.currentTime - startedAt);
    source.onended = null;
    try { source.stop(); } catch {}
    source.disconnect();
    source = null;
  }
  function start(buffer, stationId, fallback) {
    const position = positions[stationId];
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = fallback;
    source.connect(filter);
    isStandby = fallback;
    const offset = fallback ? 0 : position.seconds % buffer.duration;
    startedAt = context.currentTime - offset;
    const voice = source;
    voice.onended = () => {
      if (source !== voice || stationId !== selected || fallback) return;
      voice.disconnect();
      source = null;
      position.seconds = 0;
      position.index = (position.index+1) % stations[stationId].list.length;
      revision++;
      void schedule();
    };
    voice.start(0, offset);
    state(fallback ? 'standby' : 'playing');
  }

  // Local four-bar interlude for damaged, missing or unsupported MP3 files.
  // Each channel keeps its meter and harmonic character while the player drives.
  function standby(id) {
    const waltz = id === 4;
    const beats = waltz ? 3 : 4;
    const bpm = [0,126,98,145,104,112][id] || 110;
    const unit = 60 / bpm, rate = 11025;
    const sampleCount = Math.round(unit * beats * 4 * rate);
    const buffer = context.createBuffer(1, sampleCount, rate);
    const data = buffer.getChannelData(0);
    const chordRoots = [0,5,7,0];
    const line = [[7,10,12,9],[9,7,4,2],[2,5,9,7],[4,2,0,7]];
    for (let bar = 0; bar < 4; bar++) {
      for (let step = 0; step < beats; step++) {
        const beat = bar * beats + step;
        const root = ([0,55,58,53,57,55][id] || 55) + chordRoots[bar];
        const bass = root - (step % 2 ? 5 : 12);
        playNote(beat, bass, waltz ? 0.7 : 0.82, 0.22, 0.15);
        playNote(beat + (waltz ? 0 : 0.08), root+12+line[bar][step], 0.68, 0.16, id === 1 ? 0.6 : 0.22);
        if (step > 0) {
          playNote(beat, root+4, 0.4, 0.10, 0.12);
          playNote(beat, root+7, 0.4, 0.07, 0.12);
        }
        if (!waltz && step % 2 === 1) playNote(beat+0.66, root+10, 0.21, 0.1, 0.28);
      }
    }
    function playNote(beat, pitch, length, amplitude, harmonic) {
      const offset = Math.round(beat * unit * rate);
      const count = Math.min(sampleCount-offset, Math.round(length * unit * rate));
      const phase = 2*Math.PI*440*Math.pow(2,(pitch-69)/12)/rate;
      for (let i = 0; i < count; i++) {
        const env = Math.min(1,i/(0.009*rate),(count-i)/(0.02*rate)) * Math.exp(-2.4*i/count);
        data[offset+i] += amplitude*env*(Math.sin(i*phase)+harmonic*Math.sin(i*phase*2));
      }
    }
    return buffer;
  }

  async function schedule() {
    if (busy || !selected) return;
    busy = true;
    let work;
    try {
      do {
        work = revision;
        if (!selected) break;
        const id = selected, tracks = stations[id].list, pos = positions[id];
        state('loading');
        let loaded = false;
        for (let attempt = 0; attempt < tracks.length && work === revision; attempt++) {
          const request = new AbortController();
          fetching = request;
          const timer = setTimeout(() => request.abort(), typeof tracks[pos.index] === 'string' ? 7000 : 25000);
          try {
            const tr = tracks[pos.index];
            const response = typeof tr === 'string' ? await fetch('radio/'+tr+'.mp3', {signal:request.signal}) : await fetch(await commonsURL(tr, request.signal), {signal:request.signal});
            if (!response.ok) throw new Error('Unavailable track');
            const bytes = await response.arrayBuffer();
            if (work !== revision) break;
            const buffer = await context.decodeAudioData(bytes);
            if (work !== revision) break;
            if (!buffer || buffer.duration <= 0) throw new Error('Empty track');
            start(buffer,id,false);
            if (typeof tr !== 'string' && engine.onTrack) engine.onTrack(tr);
            loaded = true;
            break;
          } catch {
            if (work !== revision) break;
            pos.index = (pos.index+1) % tracks.length;
            pos.seconds = 0;
          } finally {
            clearTimeout(timer);
            if (fetching === request) fetching = null;
          }
        }
        if (work === revision && !loaded && stations[id].local) {
          for (const name of stations[id].local) {
            try { const r = await fetch('radio/'+name+'.mp3'); if (!r.ok) continue; const buf = await context.decodeAudioData(await r.arrayBuffer()); if (work !== revision) break; start(buf,id,true); loaded = true; if (engine.onTrack) engine.onTrack({n:'离线备用节目', a:'网络不通 · 联网后自动播放原版老唱片'}); break } catch {}
          }
        }
        if (work === revision && !loaded) start(standby(id),id,true);
      } while (work !== revision);
    } finally { busy = false; }
  }
  function select(id) {
    const next = stations[id]?.list ? id : 0;
    if (next === selected) return;
    stop();
    selected = next;
    revision++;
    fetching?.abort();
    session(Boolean(selected) && !document.hidden);
    if (!selected) { state('off'); return; }
    engine.hiss(0.14,2400,0.07);
    void schedule();
  }
  function sync() {
    const id = currentSelection();
    engine.curSt = id;
    select(id);
    if (document.hidden) {
      session(false);
      if (context.state === 'running') context.suspend().catch(() => {});
    } else {
      unlock();
    }
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  // On touch devices, pointerup/click may be the first activation Safari accepts.
  window.addEventListener('pointerup',unlock,{capture:true,passive:true});
  window.addEventListener('click',unlock,{capture:true,passive:true});
  window.addEventListener('keydown',unlock,{capture:true,passive:true});
  return {select,sync,unlock};
}

