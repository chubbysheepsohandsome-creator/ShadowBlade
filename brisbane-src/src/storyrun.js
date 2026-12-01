// 剧情任务运行器：读取 MISSIONS，逐步推进
import { MISSIONS } from './missiondata.js';
export { MISSIONS };

export class StoryRunner {
  constructor(G) { this.G = G; this.m = null; this.i = 0; this.s = null }
  get active() { return !!this.m }
  progress() { return this.G.load('story', { done: [], unlocked: 1 }) }
  start(id) { const m = MISSIONS.find(x => x.id === id); if (!m) return; this.cleanup(); this.m = m; this.i = 0; this.G.big('第' + m.chapter + '章 · ' + m.title, m.desc); setTimeout(() => this.enter(), 1600) }
  cleanup() { if (this.s && this.s.npc) this.s.npc.remove(); this.s = null; this.G.clearMarker() }
  abort(why) { if (!this.m) return; const id = this.m.id; this.cleanup(); this.m = null; this.G.big('任务失败', why || '已放弃'); this.G.toast('可以在 📖 剧情点重新开始'); this.G.dialogClose() }
  pos(place) { if (!place) return { x: 0, z: 0 }; if (typeof place === 'string') return this.G.landmark(place); return place }
  enter() {
    this.cleanup(); const m = this.m; if (!m) return;
    if (this.i >= m.steps.length) { const pr = this.progress(); if (!pr.done.includes(m.id)) pr.done.push(m.id); pr.unlocked = Math.max(pr.unlocked, Math.min(MISSIONS.length, m.id + 1)); this.G.save('story', pr); this.G.big('任务完成', m.title); this.m = null; return }
    const st = m.steps[this.i]; const s = this.s = { st, t: 0, hits: 0 };
    const P = this.G.player();
    switch (st.t) {
      case 'talk': this.G.dialog(st.lines, () => this.next()); break;
      case 'reward': this.G.money(st.money, '任务报酬'); this.next(); break;
      case 'wait': s.left = st.s; this.G.toast(st.label || '等待中…'); break;
      case 'goto': case 'deliver': { const p = this.pos(st.place); s.p = p; s.left = st.time || 0; this.G.setMarker(p.x, p.z, st.label || st.place); if (st.t === 'deliver') this.G.toast('小心驾驶！撞车超过 ' + (st.maxHits ?? 2) + ' 次就失败'); break }
      case 'escape': this.G.addWanted(st.wanted); s.left = st.time || 0; this.G.toast(st.label || '甩掉警察！'); break;
      case 'follow': case 'chase': { const n = st.npc; const from = this.pos(n.start || n.route[0]); const route = [from, ...n.route.map(r => this.pos(r))]; s.npc = this.G.spawnNPCCar({ route, speed: n.speed * (st.t === 'chase' ? 1 : .85), label: n.label, x: from.x, z: from.z, away: st.t === 'chase' }); s.lost = 0; this.G.toast(st.label || (st.t === 'chase' ? '追上目标！' : '跟上目标！')); break }
    }
  }
  next() { this.i++; this.enter() }
  hit(imp) { if (this.s && this.s.st.t === 'deliver' && imp > 3) { this.s.hits++; this.G.toast('货物受到撞击！(' + this.s.hits + '/' + (this.s.st.maxHits ?? 2) + ')'); if (this.s.hits > (this.s.st.maxHits ?? 2)) this.abort('货物撞坏了') } }
  update(dt) {
    const s = this.s; if (!this.m || !s) return; const st = s.st; const P = this.G.player(); s.t += dt;
    if (st.t === 'wait') { s.left -= dt; if (s.left <= 0) this.next(); return }
    if (st.t === 'goto' || st.t === 'deliver') { if (st.time) { s.left -= dt; if (s.left <= 0) return this.abort('超时了') } const d = Math.hypot(P.x - s.p.x, P.z - s.p.z); if (d < (st.r || 15) && (!P.inCar || Math.abs(P.speed) < 8)) this.next(); return }
    if (st.t === 'escape') { if (st.time) { s.left -= dt; if (s.left <= 0) return this.abort('没能甩掉警察') } if (s.t > 2 && this.G.wanted() === 0) this.next(); return }
    if (st.t === 'follow' || st.t === 'chase') { const n = s.npc; if (!n) return; this.G.setMarker(n.x, n.z, st.npc.label, true); const d = Math.hypot(P.x - n.x, P.z - n.z);
      if (st.t === 'follow') { const [a, b] = st.keepDist || [15, 80]; if (d < a) { s.close = (s.close || 0) + dt; if (s.close > 2.5) return this.abort(st.fail || '靠太近被发现了') } else s.close = 0; if (d > b) { s.lost += dt; if (s.lost > 6) return this.abort(st.fail || '跟丢了') } else s.lost = 0; if (n.done) this.next() }
      else { if (d < (st.catchDist || 9)) { this.G.big('逼停了！', ''); this.next(); return } if (d > 260) { s.lost += dt; if (s.lost > 8) return this.abort('目标跑掉了') } else s.lost = 0; if (n.done) { n.loop() } } }
  }
  hud() { const s = this.s; if (!this.m || !s) return ''; const st = s.st; let t = '📖 ' + this.m.title + ' · ' + (st.label || ''); if (s.left > 0 && (st.time || st.t === 'wait')) t += ` · <b style="color:${s.left < 10 ? '#f87171' : '#fde047'}">${Math.ceil(s.left)}s</b>`; if (st.t === 'follow' || st.t === 'chase') { const P = this.G.player(); t += ' · ' + Math.round(Math.hypot(P.x - s.npc.x, P.z - s.npc.z)) + ' m' } return t }
}
