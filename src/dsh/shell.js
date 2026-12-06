// DSH 外壳：把共用场景模块接到 DSH 上。build.mjs 会把 src/scene 下的模块拼进下方的 SCENE 占位处，
// 生成插件根目录的 client.js。场景模块里不出现任何 DSH 接口，DSH 相关的都在这里。
// 面板的设计见 design/面板原型.html（土木信息化之路：阶段牌 + 小李老师 + 信息层）。
window.__ModuleLoader__.load({
  id: '@local/dsh-xiaojun-timeline',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useSyncExternalStore, useLayoutEffect } = React

    /*@@SCENE@@*/

    const ID = '@local/dsh-xiaojun-timeline'
    const KEY = 'dsh-xiaojun-timeline:v1'
    const RANK = { off: 0, low: 1, high: 2, max: 3 }
    /** 四个档位 = 土木信息化的四个阶段（2026-12-05 定）。段 4 援藏是主线上的插曲 */
    const STAGE = { off: '从图纸到数字', low: '数字化', high: '平台化 · 孪生', max: '智能化 · 互联' }
    const ZONES = { off: [0, 0.2], low: [0.2, 0.4], high: [0.4, 0.7], max: [0.7, 1] }
    const TIER_COLOR = { off: '#8f98a3', low: '#5fa35a', high: '#2f6fd6', max: '#d99a1c' }
    const INTERLUDE = 4
    const stageOf = (seg) => (seg === SEGMENTS[INTERLUDE] ? '插曲' : STAGE[seg.tier])

    const SCENE_W = 448, SCENE_H = 280, STRIP_H = 114
    const L = 26, R = 26
    const xOf = q => L + q * (SCENE_W - L - R)
    const qOf = x => Math.max(0, Math.min(1, (x - L) / (SCENE_W - L - R)))
    /** 点档位时小人走到哪：最大 = 终点“贯通” */
    const tierQ = tier => (tier === 'max' ? 1 : ANCHORS[tier])
    const easeOut = k => 1 - Math.pow(1 - k, 3)
    const easeIO = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
    function isDark() {
      const v = document.body.getAttribute('data-ds-dark-theme')
      return v !== null && v !== 'false'
    }

    // ---------- 存下来的设置 ----------
    function loadSaved() {
      try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
    }
    const saved = loadSaved()
    /** React 要知道的少量设置：背景开关、引导语是否收起 */
    let snapshot = { bg: saved.bg === 'always' ? 'always' : 'home', coach: !saved.coachDone }
    const listeners = new Set()
    const store = {
      get: () => snapshot,
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      set(patch) { snapshot = { ...snapshot, ...patch }; persist(); listeners.forEach(fn => fn()) },
    }
    const useStore = () => useSyncExternalStore(store.subscribe, store.get)
    function persist() {
      try {
        localStorage.setItem(KEY, JSON.stringify({ p: eng.p, bg: snapshot.bg, seen: eng.seen, coachDone: !snapshot.coach }))
      } catch { /* 无痕模式等 */ }
    }

    // ---------- 画面引擎：一份进度，卡片和首页背景共用，每帧推进 ----------
    const eng = {
      p: typeof saved.p === 'number' ? saved.p : ANCHORS.high,
      prevP: 0, lastP: 0, facing: 1,
      committed: undefined,  // 模型当前档位（座位组件同步进来）
      efforts: [],           // 模型支持的档位
      modelKnown: false,
      seen: !!saved.seen,    // 看过开场
      open: false,
      dragging: false,
      anim: null,            // 走到某处：{ from, to, start, dur, then }
      intro: null,           // 开场：{ start, dur, to }
      throughStart: null, through: 0,
      drifting: false, holdUntil: 0, driftLast: 0,
      homeCount: 0,          // 首页背景挂着几个（>0 时才在档内慢慢走）
      pendingRotate: false,  // 新建对话：等知道档位后换到下一段
      heroEls: new Set(),
      onSelect: null,        // 座位组件提供：切换到某档
      requestOpen: null,     // 座位组件提供：打开面板
      stamp: null,           // 面板打开时：盖章
      triggerYear: null, shownYear: null,
    }
    eng.prevP = eng.lastP = eng.p

    let figures = null
    decodeFigures().then(imgs => { figures = imgs })

    function nearestSupported(tier) {
      const e = eng.efforts
      if (e.length === 0) return undefined
      if (e.includes(tier)) return tier
      return e.reduce((best, x) => (Math.abs(RANK[x] - RANK[tier]) < Math.abs(RANK[best] - RANK[tier]) ? x : best))
    }

    /** 小人走到 q，走完执行 then */
    function walkTo(q, then) {
      eng.intro = null
      if (reducedMotion()) { eng.p = q; then && then(); return }
      const d = Math.abs(q - eng.p)
      eng.anim = { from: eng.p, to: q, start: performance.now(), dur: Math.min(900, 280 + d * 900), then }
    }
    /** 松手 / 键盘：按位置提交；落在本模型没有的档位上就走回最近的一档 */
    function commitAt(q) {
      const want = tierAt(q)
      const tier = nearestSupported(want)
      if (tier === undefined) return
      if (tier !== want) { walkTo(tierQ(tier), () => apply(tier)); return }
      apply(tier)
    }
    function apply(tier) {
      persist()
      if (tier === eng.committed || !eng.onSelect) return
      if (!eng.onSelect(tier)) return
      eng.committed = tier
      eng.stamp && eng.stamp(tier)
      renderTriggerYear(true)
      if (snapshot.coach) store.set({ coach: false })
    }

    // 开场 / 播放全程：一段一段走，每段走到它的停留点（restPoint）停一下再走下一段，
    // 让人看得清每一段。第一次打开面板时走到首页正在显示的位置；▶ 从 1991 走到 2026（全程约 28 秒）。点画面或 ■ 停止。
    // ▶ 播放中可以关掉面板，在首页的大背景上接着看；播完回到当前档位
    const LEG_MS = 1600     // 走一段
    const HOLD_MS = 900     // 在每段的停留点停
    const THROUGH_MS = 1600 // 最后停在贯通，等演完
    function startIntro(full) {
      eng.anim = null
      const to = full ? 1 : eng.p
      if (reducedMotion()) { eng.p = to; finishIntro(); return }
      const last = locate(to).index
      const pts = [0]
      for (let i = 0; i < last; i++) pts.push(restPoint(i))
      if (to - pts[pts.length - 1] > 0.005) pts.push(to)
      eng.p = 0; eng.prevP = 0
      eng.intro = { pts, i: 0, t0: performance.now(), to: pts[pts.length - 1], walking: true, full }
    }
    /** 结束开场。stay：停在当前画面（▶ 播放全程中途停止）；否则跳到终点（跳过开场） */
    function finishIntro(stay) {
      if (eng.intro) { eng.p = stay ? snap(eng.p) : eng.intro.to; eng.intro = null }
      if (!eng.seen) { eng.seen = true; persist() }
      if (!eng.open) backToTier()
    }
    /** 面板关着时播完（或停止）：首页背景回到当前档位（画面交叉淡化过去），然后接着档内轮换 */
    function backToTier() {
      eng.holdUntil = performance.now() + 5000
      if (!eng.committed || nearestSupported(tierAt(eng.p)) === eng.committed) return
      const q = tierQ(eng.committed)
      eng.anim = null; eng.p = q; eng.prevP = q; eng.throughStart = null; renderTriggerYear(false); persist()
    }
    function stepIntro(now) {
      const it = eng.intro
      const from = it.pts[it.i], to = it.pts[it.i + 1]
      if (to === undefined) { finishIntro(); return }
      const t = now - it.t0
      const isLast = it.i + 1 === it.pts.length - 1
      it.walking = t < LEG_MS
      if (it.walking) { eng.p = from + (to - from) * easeIO(t / LEG_MS); return }
      eng.p = to
      if (isLast) { if (to < THROUGH_AT || t >= LEG_MS + THROUGH_MS) finishIntro(); return } // 停在贯通时等演完
      if (t >= LEG_MS + HOLD_MS) { it.i++; it.t0 = now }
    }

    // ---------- 首页背景：档内轮换 ----------
    const DRIFT = 0.1 / 24000 // 每毫秒前进的进度：每段约 24 秒
    const pool = () => SEGMENTS.map((s, i) => i).filter(i => eng.efforts.length === 0 || SEGMENTS[i].tier === eng.committed)
    const stableStart = i => { const s = SEGMENTS[i]; return i === 0 ? s.p0 : s.p0 + ENTRY * (s.p1 - s.p0) }
    const stableEnd = i => { const s = SEGMENTS[i]; return i === SEGMENTS.length - 1 ? 1 : s.p1 - EXIT * (s.p1 - s.p0) }
    /** 每段停在哪：有锚点的段停在锚点，最后一段停在贯通，其余停在段内 70%（画面已经展开） */
    function restPoint(i) {
      const s = SEGMENTS[i]
      if (i === SEGMENTS.length - 1) return 1
      const a = Object.values(ANCHORS).find(v => v >= s.p0 && v < s.p1)
      return a !== undefined ? a : s.p0 + (s.p1 - s.p0) * 0.7
    }
    /** 新建对话：换到当前档位里的下一段（档位不变）。第一次（还没看过开场）不换，让开场停在档位锚点 */
    function rotate() {
      if (!eng.seen || eng.open) return
      const list = pool()
      if (list.length === 0) return
      const cur = locate(eng.p).index
      const next = list.find(i => i > cur)
      const i = next === undefined ? list[0] : next
      eng.anim = null
      eng.p = restPoint(i); eng.prevP = eng.p; eng.throughStart = null
      eng.holdUntil = performance.now() + 5000
      renderTriggerYear(true)
      persist()
    }
    /** 面板关着、首页背景在显示时，背景在当前档位里慢慢往前走；走到这一档尽头淡出、回到开头 */
    function drift(now) {
      const dt = eng.driftLast ? Math.min(100, now - eng.driftLast) : 0
      eng.driftLast = now
      eng.drifting = false
      if (eng.homeCount === 0 || eng.open || eng.intro || eng.anim || !eng.seen || !eng.modelKnown || reducedMotion()) return
      if (now < eng.holdUntil) return
      const list = pool()
      if (list.length === 0) return
      const a = stableStart(list[0]), b = stableEnd(list[list.length - 1])
      if (eng.p < a - 1e-4 || eng.p > b + 1e-4) eng.p = a
      if (eng.p >= b - 1e-6) { // 回到这一档开头：画面交叉淡化过去
        eng.p = a; eng.prevP = a; eng.throughStart = null
        return
      }
      const np = Math.min(b, eng.p + dt * DRIFT)
      const rest = list.map(restPoint).find(r => r > eng.p + 1e-6 && r <= np)
      eng.drifting = true
      if (rest !== undefined) { eng.p = rest; eng.holdUntil = now + (rest >= 1 ? 9000 : 5000) } else eng.p = np
    }

    /** 按钮上的年份：停在哪一年就显示哪一年；切档时像里程表一样滚一下 */
    function renderTriggerYear(roll) {
      const box = eng.triggerYear
      if (!box) return
      const y = String(Math.floor(yearAt(eng.p)))
      if (y === eng.shownYear && box.lastElementChild) return
      eng.shownYear = y
      const old = box.lastElementChild
      const n = document.createElement('span'); n.textContent = y
      if (roll && old && !reducedMotion()) {
        old.className = 'is-out'; n.className = 'is-in'
        box.append(n); setTimeout(() => old.remove(), 520)
      } else {
        box.replaceChildren(n)
      }
    }

    /** 每帧推进一次：开场、走动、档内轮换、贯通计时 */
    function step(now) {
      if (eng.pendingRotate && eng.modelKnown) { eng.pendingRotate = false; rotate() }
      if (eng.intro) {
        stepIntro(now)
      } else if (eng.anim) {
        const a = eng.anim, k = Math.min(1, (now - a.start) / a.dur)
        eng.p = a.from + (a.to - a.from) * easeOut(k)
        if (k >= 1) { eng.anim = null; eng.p = a.to; a.then && a.then() }
      }
      drift(now)
      if (eng.p - eng.lastP > 1e-5) eng.facing = 1
      else if (eng.p - eng.lastP < -1e-5) eng.facing = -1
      eng.lastP = eng.p
      // 贯通：从下面走到终点时开始演，退回 99% 以下复位；停在终点但没看过演出时直接显示结果
      if (eng.p >= THROUGH_AT && eng.prevP < THROUGH_AT) eng.throughStart = now
      if (eng.p < 0.99) eng.throughStart = null
      eng.prevP = eng.p
      eng.through = eng.p < THROUGH_AT ? 0 : eng.throughStart == null || reducedMotion() ? 1 : Math.min(1, (now - eng.throughStart) / 1500)
      renderTriggerYear(false)
    }

    // 一个 rAF 循环：推进引擎，再画各个画布。没有画布挂着时停下
    const frameSubs = new Set()
    let raf = 0
    let failed = false
    function loop(now) {
      raf = requestAnimationFrame(loop)
      try {
        step(now)
        frameSubs.forEach(fn => fn(now))
      } catch (err) {
        if (!failed) console.error('[xiaojun-timeline] 绘制出错', err)
        failed = true
      }
    }
    function onFrame(fn) {
      frameSubs.add(fn)
      if (!raf) raf = requestAnimationFrame(loop)
      return () => {
        frameSubs.delete(fn)
        if (frameSubs.size === 0 && raf) { cancelAnimationFrame(raf); raf = 0 }
      }
    }
    function useFrame(fn, deps) {
      useEffect(() => onFrame(fn), deps)
    }

    function sizeCanvas(el, w, hh) {
      const dpr = window.devicePixelRatio || 1
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(hh * dpr)) {
        el.width = Math.round(w * dpr); el.height = Math.round(hh * dpr)
      }
      const c = el.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      return c
    }
    /**
     * 场景画布的交叉淡化：换段（或一下跳出一大截，比如回到当前档位、新建对话换段）时，
     * 先把上一帧存下来，新画面画好后把旧画面盖在上面、在 FADE_MS 内淡掉，不再硬切。
     * 自己拖动时不淡化（手跟画面要同步）。
     */
    const FADE_MS = 900
    function makeFader() { return { snap: null, start: null, lastIdx: null, lastP: null } }
    function drawSceneFaded(el, w, hh, now, fader) {
      const opts = sceneOpts(now)
      const idx = locate(opts.p).index
      const jumped = fader.lastP !== null && (idx !== fader.lastIdx || Math.abs(opts.p - fader.lastP) > 0.03)
      if (jumped && !eng.dragging && !reducedMotion() && el.width > 0) {
        if (!fader.snap) fader.snap = document.createElement('canvas')
        fader.snap.width = el.width; fader.snap.height = el.height
        fader.snap.getContext('2d').drawImage(el, 0, 0)
        fader.start = now
      }
      const c = sizeCanvas(el, w, hh)
      drawScene(c, w, hh, opts)
      if (fader.start !== null) {
        const k = (now - fader.start) / FADE_MS
        if (k >= 1 || fader.snap.width !== el.width || fader.snap.height !== el.height) fader.start = null
        else {
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0)
          c.globalAlpha = 1 - easeIO(k)
          c.drawImage(fader.snap, 0, 0)
          c.restore()
        }
      }
      fader.lastIdx = idx; fader.lastP = opts.p
    }
    function sceneOpts(now) {
      return { p: eng.p, t: reducedMotion() ? 0 : now / 1000, dark: isDark(), through: eng.through, hud: false, figures }
    }

    // ---------- 土木信息化之路（面板下方的控件） ----------
    // 上：四块阶段牌（= 四个档位，点一下切换）；中：地面，小李老师走在上面（= 滑块）；
    // 下：信息层，四个阶段画法不同：图纸 → 数字化 → 平台化·孪生 → 智能化·互联。走过的实、前面的淡。
    const BY0 = 3, BY1 = 35, GY = 74, TY = 89, TR = 6, MH = 38
    /** 小人在每段穿哪身：坐着和站讲台的立绘换成同年代的站姿 */
    const WALK = ['seg0-student-book', 'seg5-shirt-mic', 'seg2-hardhat-laptop', 'seg3-vest-scanner', 'seg4-coat-chalk',
      'seg5-shirt-mic', 'seg5-shirt-mic', 'seg7-station-model', 'seg8-tablet-agent', 'seg8-tablet-agent', 'seg10-lead']
    const zoneAt = x => { const q = qOf(x); return TIERS.find(t => q < ZONES[t][1]) || 'max' }

    function drawLayer(c, pen, S, tier, x0, x1, now) {
      const top = TY - TR, bot = TY + TR
      const tunnel = (opt) => { pen.line([[x0, top], [x1, top]], opt); pen.line([[x0, bot], [x1, bot]], opt) }
      if (tier === 'off') { // 图纸：铅笔线 + 排线 + 尺寸线
        tunnel({ lw: 1.1 })
        c.save(); c.strokeStyle = S.ink; c.globalAlpha *= 0.4; c.lineWidth = 0.6
        for (let x = x0 - 12; x < x1; x += 4) { c.beginPath(); c.moveTo(x, bot); c.lineTo(x + 12, top); c.stroke() }
        c.restore()
        pen.line([[x0 + 4, bot + 5], [x1 - 4, bot + 5]], { lw: 0.6 })
      } else if (tier === 'low') { // 数字化：管环 + 扫描线
        tunnel({ lw: 1.2, digital: true })
        c.save(); c.strokeStyle = S.digital; c.globalAlpha *= 0.75; c.lineWidth = 0.8
        for (let x = x0 + 5; x < x1 - 2; x += 7) { c.beginPath(); c.moveTo(x, top + 1); c.lineTo(x, bot - 1); c.stroke() }
        c.restore(); c.save()
        const sx = x0 + ((now / 1800) % 1) * (x1 - x0)
        c.strokeStyle = '#36c8ff'; c.lineWidth = 1.4
        c.beginPath(); c.moveTo(sx, top - 3); c.lineTo(sx, bot + 3); c.stroke()
        c.restore()
      } else if (tier === 'high') { // 平台化·孪生：上方虚线孪生体 + 数据流
        tunnel({ lw: 1.3, digital: true })
        pen.line([[x0, top - 5], [x1, top - 5]], { lw: 0.8, dash: [3, 2], digital: true })
        const dots = []
        for (let i = 0; i < 14; i++) { const u = ((now / 2600) + i / 14) % 1; dots.push([x0 + u * (x1 - x0), TY + Math.sin(i * 1.7) * (TR - 2), 0.9]) }
        pen.dots(dots, { size: 1.6, digital: true })
      } else { // 智能化·互联：节点成网，连到地面
        tunnel({ lw: 1.4, digital: true })
        const nodes = []
        for (let x = x0 + 8; x < x1 - 4; x += 18) nodes.push(x)
        c.save(); c.strokeStyle = S.digital; c.lineWidth = 0.8
        if (S.glow > 0) { c.shadowColor = S.glowColor; c.shadowBlur = 5 }
        nodes.forEach((x, i) => {
          c.beginPath(); c.moveTo(x, top); c.lineTo(x + 9, GY + 1); c.stroke()
          if (i) { c.beginPath(); c.moveTo(nodes[i - 1], TY); c.lineTo(x, TY); c.stroke() }
        })
        nodes.forEach((x, i) => {
          const pulse = 0.5 + 0.5 * Math.sin(now / 400 + i)
          c.fillStyle = S.digital; c.beginPath(); c.arc(x, TY, 1.6 + pulse, 0, Math.PI * 2); c.fill()
        })
        c.restore()
      }
    }

    function drawRoad(c, now) {
      const w = SCENE_W, hh = STRIP_H, p = eng.p
      const S = eraStyle(p, isDark())
      paper(c, S, w, hh)
      const pen = makePen(c, S)
      const here = tierAt(p)
      const xp = xOf(p)
      const hasTiers = eng.efforts.length > 0

      // 阶段牌：箭头形，一块接一块往右推进
      for (const tier of TIERS) {
        const [a, b] = ZONES[tier]
        const x0 = xOf(a) + 2, x1 = xOf(b) - 2
        const ok = !hasTiers || eng.efforts.includes(tier)
        const on = hasTiers && eng.committed === tier
        const col = ok ? TIER_COLOR[tier] : '#a7adb5'
        const tip = tier === 'max' ? 0 : 6
        pen.poly([[x0, BY0], [x1, BY0], [x1 + tip, (BY0 + BY1) / 2], [x1, BY1], [x0, BY1], [x0 + (tier === 'off' ? 0 : 6), (BY0 + BY1) / 2]],
          { fill: col, lw: on ? 1.8 : 1, wash: on ? 0.85 : here === tier ? 0.4 : ok ? 0.18 : 0.08, dash: ok ? undefined : [2.5, 2.5], digital: on && S.glow > 0, seed: 7 })
        const cx = (x0 + x1) / 2 + (tier === 'off' ? 0 : 3)
        const txt = on && !S.dark ? '#ffffff' : ok ? 'ink' : '#9aa1aa'
        if (hasTiers) pen.text(TIER_LABELS[tier], cx, BY0 + 14, { size: 12.5, weight: on ? 800 : 600, align: 'center', color: txt })
        pen.text(STAGE[tier], cx, hasTiers ? BY0 + 27 : BY0 + 20, { size: 10, align: 'center', color: txt })
      }

      pen.line([[4, GY], [w - 4, GY]], { lw: 1.5 })

      // 信息层：走过的实、前面的淡
      for (const tier of TIERS) {
        const [a, b] = ZONES[tier]
        const x0 = xOf(a), x1 = xOf(b)
        for (const [cx0, cx1, alpha] of [[x0, Math.min(x1, xp), 1], [Math.max(x0, xp), x1, 0.22]]) {
          if (cx1 - cx0 < 0.5) continue
          c.save(); c.beginPath(); c.rect(cx0, GY + 1, cx1 - cx0, hh - GY - 14); c.clip()
          c.globalAlpha = alpha
          pen.alpha(alpha, () => drawLayer(c, pen, S, tier, x0, x1, now))
          c.restore()
        }
        if (a > 0) pen.line([[x0, GY + 3], [x0, hh - 16]], { lw: 0.6, dash: [2, 3] })
      }

      // 贯通 = 数据打通：一道金光从头扫到尾
      if (eng.through > 0) {
        const xa = xOf(0), xb = xa + eng.through * (xOf(1) - xa)
        c.save()
        c.strokeStyle = '#e6a91e'; c.lineWidth = 2.2; c.shadowColor = '#ffd36b'; c.shadowBlur = 8
        c.beginPath(); c.moveTo(xa, TY); c.lineTo(xb, TY); c.stroke()
        const g = c.createRadialGradient(xb, TY, 1, xb, TY, 22)
        g.addColorStop(0, 'rgba(255,230,150,.9)'); g.addColorStop(1, 'rgba(255,230,150,0)')
        c.fillStyle = g; c.fillRect(xb - 24, TY - 24, 48, 48)
        c.restore()
      }

      // 小李老师：走动时颠步，往回走转身；进入新的一段时换装
      const moving = (eng.dragging || eng.anim || (eng.intro && eng.intro.walking)) && !reducedMotion()
      const { index, local } = locate(p)
      const k = index === 0 ? 1 : Math.min(1, local / 0.1)
      const pairs = index === 0 || WALK[index] === WALK[index - 1] ? [[WALK[index], 1]] : [[WALK[index - 1], 1 - k], [WALK[index], k]]
      const bob = moving ? Math.abs(Math.sin(now / 110)) * 2.2 : 0
      const tilt = moving ? Math.sin(now / 110) * 0.05 : 0
      c.save(); c.globalAlpha = 0.18; c.fillStyle = S.ink
      c.beginPath(); c.ellipse(xp, GY + 1, 8 - bob, 2, 0, 0, Math.PI * 2); c.fill(); c.restore()
      if (figures) {
        for (const [name, a] of pairs) {
          const img = figures[name], f = FIGS[name]
          if (!img || a <= 0.01) continue
          const fw = MH * f.aspect
          c.save()
          c.globalAlpha = a
          c.translate(xp, GY - bob)
          c.rotate(tilt)
          if (eng.facing < 0) c.scale(-1, 1)
          c.drawImage(img, -fw * f.foot[0], -MH * f.foot[1], fw, MH)
          c.restore()
        }
      }

      // 年代刻度
      c.save(); c.strokeStyle = S.ink; c.globalAlpha = 0.5; c.lineWidth = 0.8
      for (const s of SEGMENTS) { const x = xOf(s.p0); c.beginPath(); c.moveTo(x, hh - 14); c.lineTo(x, hh - 10); c.stroke() }
      c.restore()
      for (const [q, label] of [[0, '1991'], [0.2, '2007'], [0.4, '2016'], [0.7, '2024'], [1, '今天']]) {
        pen.text(label, Math.min(w - 14, Math.max(14, xOf(q))), hh - 1, { size: 9.5, align: 'center' })
      }
    }

    // ---------- 面板 ----------
    function Panel({ pos, locked, canCommit, efforts, error }) {
      const s = useStore()
      const [gear, setGear] = useState(false)
      const sceneRef = useRef(null), roadRef = useRef(null), tipRef = useRef(null)
      const fader = useRef(makeFader())
      const yearRef = useRef(null), titleRef = useRef(null), pillRef = useRef(null), pillTextRef = useRef(null)
      const stampRef = useRef(null), stampTextRef = useRef(null), skipRef = useRef(null), playRef = useRef(null)
      const last = useRef({})
      const live = useRef({ k: 1 })
      live.current.canCommit = canCommit // 每帧的回调只建一次，用它读最新的值
      const popRef = useRef(null)

      // 窗口小了（或 DSH 放大了界面）就把整个面板等比缩小，放进按钮上方的空间里。
      // 用 transform 缩放：面板自身尺寸不变（offsetWidth/Height 不受影响），所以能量出原始大小再算比例
      useLayoutEffect(() => {
        const el = popRef.current
        if (!el) return undefined
        const fit = () => {
          const natW = el.offsetWidth, natH = el.offsetHeight
          if (!natW || !natH) return
          const k = Math.max(0.45, Math.min(1, pos.maxH / natH, pos.maxW / natW))
          live.current.k = k
          el.style.setProperty('--xjt-k', String(k))
          el.style.right = Math.max(12, Math.min(pos.right, window.innerWidth - 12 - natW * k)) + 'px'
        }
        fit()
        const ro = new ResizeObserver(fit)
        ro.observe(el)
        return () => ro.disconnect()
      }, [pos.maxH, pos.maxW, pos.right, pos.bottom])

      // 盖章
      useEffect(() => {
        eng.stamp = (tier) => {
          const st = stampRef.current
          if (!st || reducedMotion()) return
          stampTextRef.current.textContent = TIER_LABELS[tier]
          st.classList.remove('is-go'); void st.offsetWidth; st.classList.add('is-go')
        }
        return () => { eng.stamp = null }
      }, [])

      // 打开：第一次看开场，否则把焦点放到控件上
      useEffect(() => {
        eng.open = true
        if (!eng.seen) startIntro(false)
        else if (roadRef.current) roadRef.current.focus({ preventScroll: true })
        return () => {
          eng.open = false; eng.dragging = false
          // ▶ 播放全程中关掉面板：接着在首页背景上播，播完自己回到当前档位
          if (eng.intro && eng.intro.full) { persist(); return }
          if (eng.intro) finishIntro()
          // 看完没切档就关掉：画面回到当前档位，首页背景和按钮年份才对得上
          if (eng.committed && nearestSupported(tierAt(eng.p)) !== eng.committed) { eng.anim = null; eng.p = tierQ(eng.committed); eng.prevP = eng.p; renderTriggerYear(false) }
          eng.open = false; eng.dragging = false; persist()
        }
      }, [])

      useFrame((now) => {
        const sc = sceneRef.current, rd = roadRef.current
        if (!sc || !rd) return
        drawSceneFaded(sc, SCENE_W, SCENE_H, now, fader.current)
        drawRoad(sizeCanvas(rd, SCENE_W, STRIP_H), now)
        // 文字只在变化时改
        const { seg } = locate(eng.p)
        const year = Math.floor(yearAt(eng.p))
        const l = last.current
        if (l.year !== year) { yearRef.current.textContent = year; l.year = year }
        if (l.seg !== seg) {
          l.seg = seg
          titleRef.current.textContent = seg.title
          pillTextRef.current.textContent = seg === SEGMENTS[INTERLUDE] ? '插曲 · 援藏' : STAGE[seg.tier]
          pillRef.current.style.setProperty('--xjt-pill', seg === SEGMENTS[INTERLUDE] ? '#8f98a3' : TIER_COLOR[seg.tier])
        }
        if (skipRef.current) skipRef.current.classList.toggle('is-on', !!eng.intro)
        const playing = !!eng.intro
        if (l.playing !== playing) {
          l.playing = playing
          playRef.current.textContent = playing ? '■' : '▶'
          playRef.current.title = playing ? '停止播放' : '从 1991 年走一遍李老师的土木信息化之路'
          playRef.current.setAttribute('aria-label', playing ? '停止播放' : '播放全程')
        }
        rd.setAttribute('aria-valuenow', String(Math.round(eng.p * 100)))
        rd.setAttribute('aria-valuetext', `${year} 年 · ${seg.title} · 土木信息化 ${stageOf(seg)}${eng.committed ? ' · 思考强度 ' + TIER_LABELS[eng.committed] : ''}`)
        if (eng.dragging) showTip(xOf(eng.p), dragTip())
      }, [])

      function showTip(x, text) {
        const tip = tipRef.current
        if (!tip) return
        tip.textContent = text
        const half = Math.min(tip.offsetWidth / 2 || 60, SCENE_W / 2)
        tip.style.left = Math.max(half, Math.min(SCENE_W - half, x)) + 'px'
        tip.classList.add('is-on')
      }
      const hideTip = () => tipRef.current && tipRef.current.classList.remove('is-on')
      function dragTip() {
        const tier = tierAt(eng.p), to = nearestSupported(tier)
        const { seg } = locate(eng.p)
        if (to === undefined || !live.current.canCommit) return seg.title
        return `${seg.title} · 松手 → ${TIER_LABELS[to]}${to !== tier ? `（本模型没有“${TIER_LABELS[tier]}”）` : ''}`
      }
      // 面板可能被缩小：屏幕上的位置除以缩放比例，换回画布坐标
      const localXY = (e) => { const r = roadRef.current.getBoundingClientRect(), k = live.current.k; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k } }
      const signAt = (x, y) => (y <= BY1 + 2 ? zoneAt(x) : null)

      function onPointerDown(e) {
        if (eng.intro) finishIntro()
        const { x, y } = localXY(e)
        const sign = signAt(x, y)
        if (sign) {
          if (!efforts.includes(sign)) { showTip(x, efforts.length ? `当前模型没有“${TIER_LABELS[sign]}”这一档` : '当前模型没有推理档位，只能看画面'); return }
          if (!canCommit) { showTip(x, '现在不能切换'); return }
          walkTo(tierQ(sign), () => apply(sign))
          return
        }
        eng.anim = null
        eng.dragging = true
        roadRef.current.classList.add('is-dragging')
        roadRef.current.setPointerCapture(e.pointerId)
        eng.p = qOf(x)
      }
      function onPointerMove(e) {
        const { x, y } = localXY(e)
        if (eng.dragging) { eng.p = qOf(x); return }
        const sign = signAt(x, y)
        if (sign) {
          const ok = efforts.includes(sign)
          showTip(x, `${STAGE[sign]} · ` + (ok ? (eng.committed === sign ? `当前思考强度：${TIER_LABELS[sign]}` : `点一下切换到“${TIER_LABELS[sign]}”`) : `当前模型没有“${TIER_LABELS[sign]}”这一档`))
        } else {
          const { seg } = locate(qOf(x))
          showTip(x, `${Math.floor(seg.y0)}–${Math.floor(seg.y1)} · ${seg.title}`)
        }
      }
      function endDrag() {
        if (!eng.dragging) return
        eng.dragging = false
        roadRef.current && roadRef.current.classList.remove('is-dragging')
        hideTip()
        const q = snap(eng.p)
        const done = () => (canCommit ? commitAt(q) : persist())
        if (Math.abs(q - eng.p) > 0.001) walkTo(q, done); else done()
      }
      function onKeyDown(e) {
        const stepSize = e.shiftKey ? 0.1 : 0.02
        let handled = true
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { eng.anim = null; eng.p = Math.min(1, eng.p + stepSize) }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { eng.anim = null; eng.p = Math.max(0, eng.p - stepSize) }
        else if (e.key === 'Home') { eng.anim = null; eng.p = 0 }
        else if (e.key === 'End') { eng.anim = null; eng.p = 1 }
        else if (/^[1-4]$/.test(e.key)) {
          const tier = TIERS[Number(e.key) - 1]
          if (efforts.includes(tier) && canCommit) walkTo(tierQ(tier), () => apply(tier))
        } else handled = false
        if (handled) e.preventDefault()
      }
      function onKeyUp(e) {
        if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
          const q = snap(eng.p); eng.p = q
          if (canCommit) commitAt(q); else persist()
        }
      }

      return createPortal(h('div', {
        ref: popRef,
        className: 'xjt-popup', role: 'dialog', 'aria-label': '思考强度 · 土木信息化之路',
        style: { bottom: pos.bottom + 'px', right: pos.right + 'px' },
        'data-xjt-popup': '',
      },
      h('div', { className: 'xjt-head' },
        h('span', { ref: yearRef, className: 'xjt-head-year' }),
        h('span', { ref: titleRef, className: 'xjt-head-title' }),
        h('button', { ref: playRef, type: 'button', className: 'xjt-icon', title: '从 1991 年走一遍李老师的土木信息化之路', 'aria-label': '播放全程',
          onClick: () => {
            if (eng.intro) { finishIntro(eng.intro.full); return }
            startIntro(true); if (snapshot.coach) store.set({ coach: false })
          } }, '▶'),
        h('button', { type: 'button', className: 'xjt-icon', title: '设置', 'aria-label': '设置', 'aria-expanded': gear, onClick: () => setGear(v => !v) }, '⚙')),
      gear && h('div', { className: 'xjt-settings' },
        h('label', null,
          h('input', { type: 'checkbox', checked: s.bg === 'always', onChange: e => store.set({ bg: e.target.checked ? 'always' : 'home' }) }),
          ' 对话中也显示背景（实验）'),
        h('p', null, '切换模型请用 /model。')),
      h('div', { className: 'xjt-stage', onPointerDown: () => { if (eng.intro) finishIntro(eng.intro.full) } },
        h('canvas', { ref: sceneRef, className: 'xjt-scene', 'aria-hidden': true }),
        h('div', { ref: stampRef, className: 'xjt-stamp', 'aria-hidden': true }, h('small', null, '思考强度'), h('span', { ref: stampTextRef })),
        h('div', { ref: skipRef, className: 'xjt-skip' }, '点画面停在这里 · 关掉面板可以在首页大图上接着看')),
      h('div', { className: 'xjt-road-head' },
        h('span', { className: 'xjt-road-title' }, '土木信息化之路'),
        h('span', { ref: pillRef, className: 'xjt-pill' }, '现在在 ', h('b', { ref: pillTextRef }))),
      h('div', { className: 'xjt-road-wrap' },
        h('canvas', {
          ref: roadRef, className: 'xjt-road', tabIndex: 0, role: 'slider',
          'aria-label': '土木信息化之路：生涯进度和思考强度', 'aria-valuemin': 0, 'aria-valuemax': 100,
          onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag,
          onPointerLeave: () => { if (!eng.dragging) hideTip() },
          onKeyDown, onKeyUp,
        }),
        h('div', { ref: tipRef, className: 'xjt-tip', role: 'status' })),
      s.coach && h('div', { className: 'xjt-note' }, '李老师这一路做的是', h('b', null, '土木信息化'), '：点上面的阶段切换思考强度，或拖着李老师往前走。'),
      efforts.length === 0 && h('div', { className: 'xjt-note' }, '当前模型没有推理档位：拖动只改变画面。'),
      locked && h('div', { className: 'xjt-note' }, '正在回复，暂时不能切换。'),
      error && h('div', { className: 'xjt-note xjt-error', role: 'alert' }, error),
      ), document.body)
    }

    /** 面板顶边至少离窗口顶部这么远：DSH 顶部是窗口标题栏（可拖动区域），落在那里的按钮点不到 */
    const TOP_GAP = 56

    // ---------- 模型座位：触发按钮 + 面板 ----------
    function TimelineSeat({ locked, available, directory, load, select }) {
      const dir = useSyncExternalStore(fn => directory.subscribe(fn), () => directory.getSnapshot())
      const [open, setOpen] = useState(false)
      const [error, setError] = useState(null)
      const [pos, setPos] = useState(null)
      const triggerRef = useRef(null)
      const yearRef = useRef(null)
      const lastSent = useRef(undefined)

      useEffect(() => { load() }, [load])

      const current = dir.current
      let model
      for (const g of dir.groups) for (const m of g.models) if (current && g.id === current.provider && m.id === current.model) model = m
      const reasoning = model && model.reasoning
      const efforts = reasoning ? reasoning.efforts.map(e => e.id).filter(id => id in RANK) : []
      const effective = current ? (current.reasoningEffort ?? (reasoning && reasoning.defaultEffort)) : undefined
      const effortName = reasoning && effective ? (reasoning.efforts.find(e => e.id === effective) || {}).name || effective : undefined
      const canCommit = !!current && !locked && available

      // 把模型的档位同步进引擎；外部（例如 /model 命令）改了档位时，小人走到那一档
      useEffect(() => {
        eng.efforts = efforts
        eng.modelKnown = !!current
        if (!effective || !(effective in RANK)) { eng.committed = undefined; return }
        eng.committed = effective
        if (eng.dragging || eng.anim || eng.intro) return
        if (nearestSupported(tierAt(eng.p)) !== effective) { eng.p = tierQ(effective); eng.prevP = eng.p; persist(); renderTriggerYear(false) }
      }, [effective, efforts.join(','), !!current])

      // 引擎切档时调用：发给 DSH
      useEffect(() => {
        eng.onSelect = (tier) => {
          if (!canCommit || tier === lastSent.current) return false
          lastSent.current = tier
          select({ provider: current.provider, model: current.model, reasoningEffort: tier }).then((r) => {
            lastSent.current = undefined
            if (r && !r.ok) {
              setError(r.error && r.error.message ? r.error.message : '切换失败')
              if (effective in RANK) { eng.committed = effective; walkTo(tierQ(effective)) }
            } else setError(null)
          })
          return true
        }
        eng.requestOpen = () => setOpen(true)
        return () => { eng.onSelect = null; eng.requestOpen = null }
      }, [canCommit, current && current.provider, current && current.model, effective, select])

      // 按钮年份：画布在动时每帧跟着进度（step 里），其余时候在这里和切档时更新
      useEffect(() => {
        eng.triggerYear = yearRef.current; eng.shownYear = null
        renderTriggerYear(false)
        return () => { if (eng.triggerYear === yearRef.current) eng.triggerYear = null }
      }, [])

      /** 面板贴在按钮上方、右边对齐；maxH / maxW 是能用的空间，面板放不下时会等比缩小 */
      const place = () => {
        const r = triggerRef.current && triggerRef.current.getBoundingClientRect()
        if (!r) return
        setPos({
          bottom: window.innerHeight - r.top + 8,
          right: Math.max(12, window.innerWidth - r.right),
          maxH: Math.max(120, r.top - 8 - TOP_GAP),
          maxW: Math.max(200, window.innerWidth - 24),
        })
      }
      useLayoutEffect(() => {
        if (!open) return undefined
        place()
        const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); triggerRef.current && triggerRef.current.focus() } }
        const onDown = (e) => {
          if (e.target.closest && e.target.closest('[data-xjt-popup]')) return
          if (triggerRef.current && triggerRef.current.contains(e.target)) return
          if (e.target.closest && e.target.closest('[data-xjt-where]')) return
          setOpen(false)
        }
        window.addEventListener('resize', place)
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onDown)
        return () => {
          window.removeEventListener('resize', place)
          document.removeEventListener('keydown', onKey)
          document.removeEventListener('pointerdown', onDown)
        }
      }, [open])

      const modelName = model ? model.name : (dir.status === 'loading' ? '加载中…' : '请选择模型')
      const label = effortName ? `${modelName} · ${effortName}` : modelName

      const trigger = h('button', {
        ref: triggerRef, type: 'button', className: 'xjt-trigger' + (!eng.seen && !open ? ' is-beckon' : ''),
        'aria-haspopup': 'dialog', 'aria-expanded': open,
        title: '思考强度 · 土木信息化之路',
        onClick: () => setOpen(v => !v),
      }, h('span', { ref: yearRef, className: 'xjt-year' }), h('span', { className: 'xjt-label' }, label))

      return h(React.Fragment, null, trigger,
        open && pos && h(Panel, { pos, locked, canCommit, efforts, error }))
    }

    // ---------- 首页背景层 ----------
    function TimelineHero({ hero, children }) {
      const s = useStore()
      const show = hero || s.bg === 'always'
      // 每次回到新对话首页算一次“新建对话”：背景换到当前档位的下一段
      useEffect(() => {
        if (!hero) return undefined
        eng.homeCount++
        eng.pendingRotate = true
        return () => { eng.homeCount-- }
      }, [hero])
      return h('div', { className: 'xjt-layer' },
        show && h(HeroCanvas, { hero }),
        hero && h(WhereLabel),
        children)
    }
    function HeroCanvas({ hero }) {
      const ref = useRef(null)
      const fader = useRef(makeFader())
      useEffect(() => {
        const el = ref.current
        eng.heroEls.add(el)
        return () => eng.heroEls.delete(el)
      }, [])
      useFrame((now) => {
        const el = ref.current
        if (!el || el.clientWidth === 0 || el.clientHeight === 0) return
        const w = el.clientWidth, hh = el.clientHeight
        drawSceneFaded(el, w, hh, now, fader.current)
      }, [])
      return h('canvas', { ref, className: 'xjt-hero' + (hero ? '' : ' is-chat'), 'aria-hidden': true, 'data-xiaojun-timeline': '' })
    }
    /** 首页左上角：现在画的是哪一年、哪一段、土木信息化的哪个阶段；点一下打开面板 */
    function WhereLabel() {
      const yearRef = useRef(null), titleRef = useRef(null), stageRef = useRef(null), btnRef = useRef(null)
      const last = useRef({})
      useFrame(() => {
        const { seg } = locate(eng.p)
        const year = Math.floor(yearAt(eng.p))
        const l = last.current
        if (l.year !== year) { yearRef.current.textContent = year; l.year = year }
        const stage = eng.efforts.length ? '土木信息化 · ' + stageOf(seg) : '土木信息化'
        if (l.seg !== seg || l.stage !== stage) {
          l.seg = seg; l.stage = stage
          titleRef.current.textContent = seg.title
          stageRef.current.textContent = stage
        }
        btnRef.current.classList.toggle('is-hidden', eng.open)
        const playing = !!eng.intro
        if (l.playing !== playing) {
          l.playing = playing
          stopRef.current.hidden = !playing
          btnRef.current.title = playing ? '停止播放' : '打开思考强度面板'
        }
      }, [])
      const stopRef = useRef(null)
      return h('button', {
        ref: btnRef, type: 'button', className: 'xjt-where', 'data-xjt-where': '', title: '打开思考强度面板',
        onClick: () => { if (eng.intro) finishIntro(); else if (eng.requestOpen) eng.requestOpen() },
      }, h('b', { ref: yearRef }), h('span', { ref: titleRef }), h('span', { ref: stageRef, className: 'xjt-where-stage' }),
      h('span', { ref: stopRef, className: 'xjt-where-stop', hidden: true }, '■ 停止'))
    }

    const CSS = `
.xjt-trigger { position:relative; display:inline-flex; align-items:center; gap:6px; max-width:360px; padding:2px 8px; border:0; border-radius:8px;
  background:transparent; color:var(--dsw-alias-label-secondary, inherit); font:inherit; cursor:pointer; }
.xjt-trigger:hover, .xjt-trigger[aria-expanded="true"] { background:var(--dsw-alias-hovercard-bg, rgba(127,127,127,.12)); }
.xjt-trigger.is-beckon::after { content:""; position:absolute; inset:-3px; border-radius:10px; border:2px solid var(--dsw-alias-state-business-primary, #2f6fd6);
  animation:xjt-beckon 1.8s ease-out infinite; pointer-events:none; }
@keyframes xjt-beckon { 0% { opacity:.7; transform:scale(.96); } 100% { opacity:0; transform:scale(1.12); } }
.xjt-year { position:relative; display:inline-block; height:1.5em; overflow:hidden; font-weight:600; font-variant-numeric:tabular-nums; color:var(--dsw-alias-state-business-primary, #2f6fd6); vertical-align:bottom; }
.xjt-year span { display:block; }
.xjt-year span.is-in { animation:xjt-roll-in .5s cubic-bezier(.2,.8,.2,1); }
.xjt-year span.is-out { position:absolute; top:0; left:0; animation:xjt-roll-out .5s cubic-bezier(.2,.8,.2,1) forwards; }
@keyframes xjt-roll-in { from { transform:translateY(100%); } to { transform:none; } }
@keyframes xjt-roll-out { to { transform:translateY(-100%); opacity:0; } }
.xjt-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

.xjt-popup { position:fixed; z-index:2147483000; isolation:isolate; -webkit-app-region:no-drag; width:472px; transform:scale(var(--xjt-k, 1)); padding:10px 12px; border-radius:16px; box-sizing:border-box;
  /* 底色必须不透明：DSH 的菜单底色是半透明的，首页大标题会透上来。先铺实色，再叠一层主题色 */
  background:#fff linear-gradient(var(--dsw-menu-surface-fill, transparent), var(--dsw-menu-surface-fill, transparent));
  color:var(--dsw-alias-label-primary, #1f2328);
  box-shadow:0 12px 40px rgba(0,0,0,.2); transform-origin:100% 100%; animation:xjt-pop .2s cubic-bezier(.2,.8,.2,1); }
body[data-ds-dark-theme]:not([data-ds-dark-theme="false"]) .xjt-popup,
body[data-ds-dark-theme]:not([data-ds-dark-theme="false"]) .xjt-settings { background-color:#26282d; color:var(--dsw-alias-label-primary, #eef1f4); }
.xjt-where { -webkit-app-region:no-drag; }
@keyframes xjt-pop { from { opacity:0; transform:scale(calc(var(--xjt-k, 1) * .94)) translateY(6px); } }
.xjt-head { display:flex; align-items:baseline; gap:10px; padding:0 2px 6px; font-family:"KaiTi","STKaiti","楷体",serif; }
.xjt-head-year { font-size:28px; font-weight:800; line-height:1; font-variant-numeric:tabular-nums; }
.xjt-head-title { flex:1; font-size:16px; color:var(--dsw-alias-label-secondary, #6b7280); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.xjt-icon { align-self:center; width:28px; height:28px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary, #6b7280); font-size:14px; cursor:pointer; }
.xjt-icon:hover { background:var(--dsw-alias-hovercard-bg, rgba(127,127,127,.12)); color:inherit; }
.xjt-settings { position:absolute; right:12px; top:44px; z-index:2; width:230px; padding:10px 12px; border-radius:10px; font-size:12.5px;
  background:#fff; box-shadow:0 8px 28px rgba(0,0,0,.18); }
.xjt-settings label { display:flex; gap:6px; align-items:center; }
.xjt-settings p { margin:6px 0 0; font-size:12px; color:var(--dsw-alias-label-secondary, #6b7280); }
.xjt-stage { position:relative; border-radius:10px; overflow:hidden; }
.xjt-scene { display:block; width:448px; height:280px; }
.xjt-skip { position:absolute; left:0; right:0; bottom:8px; text-align:center; font-size:12px; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,.6); opacity:0; transition:opacity .3s; pointer-events:none; }
.xjt-skip.is-on { opacity:.9; }
.xjt-stamp { position:absolute; left:14px; top:12px; padding:4px 10px 3px; border:2.5px solid #d23c2a; border-radius:6px; color:#d23c2a; text-align:center;
  font:700 15px/1.15 "KaiTi","STKaiti","楷体",serif; background:rgba(255,255,255,.55); transform:rotate(-8deg); opacity:0; pointer-events:none; }
.xjt-stamp small { display:block; font-size:10px; font-weight:400; letter-spacing:2px; }
.xjt-stamp.is-go { animation:xjt-stamp 1.9s ease-out forwards; }
@keyframes xjt-stamp { 0% { opacity:0; transform:rotate(-8deg) scale(1.9); } 12% { opacity:1; transform:rotate(-8deg) scale(.94); } 18% { transform:rotate(-8deg) scale(1); } 78% { opacity:1; } 100% { opacity:0; } }
.xjt-road-head { display:flex; align-items:center; gap:8px; margin:8px 2px 4px; }
.xjt-road-title { font:700 15px "KaiTi","STKaiti","楷体",serif; letter-spacing:1px; }
.xjt-road-title::before { content:""; display:inline-block; width:4px; height:13px; margin-right:6px; border-radius:2px; background:var(--dsw-alias-state-business-primary, #2f6fd6); vertical-align:-1px; }
.xjt-pill { margin-left:auto; padding:2px 10px; border-radius:999px; font-size:13px; white-space:nowrap; color:var(--xjt-pill, #2f6fd6);
  background:color-mix(in srgb, var(--xjt-pill, #2f6fd6) 13%, transparent); }
.xjt-road-wrap { position:relative; }
.xjt-road { display:block; width:448px; height:114px; border-radius:10px; cursor:grab; touch-action:none; outline:none; }
.xjt-road.is-dragging { cursor:grabbing; }
.xjt-road:focus-visible { box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary, #2f6fd6); }
.xjt-tip { position:absolute; bottom:calc(100% + 4px); transform:translateX(-50%); padding:3px 8px; border-radius:6px; background:rgba(30,32,36,.92); color:#fff;
  font-size:12px; white-space:nowrap; pointer-events:none; opacity:0; transition:opacity .12s; }
.xjt-tip.is-on { opacity:1; }
.xjt-note { margin:6px 2px 0; font-size:12px; color:var(--dsw-alias-label-secondary, #6b7280); }
.xjt-note.xjt-error { color:#d64545; }

.xjt-layer { display:contents; }
.xjt-hero { position:absolute; inset:0; z-index:-1; width:100%; height:100%; display:block; pointer-events:none; opacity:.55; transition:opacity .3s; }
.xjt-hero.is-chat { opacity:.25; }
.xjt-where { position:absolute; left:20px; top:16px; z-index:1; display:flex; align-items:baseline; gap:8px; padding:4px 12px; border:0; border-radius:999px;
  background:color-mix(in srgb, var(--dsw-menu-surface-fill, #fff) 65%, transparent); color:var(--dsw-alias-label-secondary, #6b7280);
  font:13px "KaiTi","STKaiti","楷体",serif; cursor:pointer; backdrop-filter:blur(4px); transition:opacity .3s; }
.xjt-where:hover { color:var(--dsw-alias-label-primary, inherit); }
.xjt-where b { font-size:16px; color:var(--dsw-alias-label-primary, inherit); font-variant-numeric:tabular-nums; }
.xjt-where-stage { padding-left:8px; border-left:1px solid rgba(127,127,127,.35); }
.xjt-where.is-hidden { opacity:0; pointer-events:none; }
.xjt-where-stop { padding-left:8px; border-left:1px solid rgba(127,127,127,.35); color:#d23c2a; font-family:inherit; }
`

    return {
      inject: ['slots', 'sessions'],
      apply(ctx) {
        ctx.effect(() => {
          const el = document.createElement('style')
          el.setAttribute('data-plugin', ID)
          el.textContent = CSS
          document.head.appendChild(el)
          return () => el.remove()
        })
        // 模型座位：priority -1 覆盖官方选择器（官方为 0）。/model 命令不受影响。
        ctx.inject(['slots', 'modelDirectories', 'sessions'], (scope) => {
          const models = scope.modelDirectories
          const sessions = scope.sessions
          scope.slots.inject('conversation.input.model', () => scope.slots.register({
            name: 'conversation.input.model',
            priority: -1,
            inject: (sessionId) => {
              const d = models.directoryFor(sessionId)
              const ok = sessions.subagentAddress(sessionId) === undefined
              return {
                available: ok,
                directory: d.store,
                load: () => { if (ok) d.load().catch(() => {}) },
                select: sel => (ok ? d.select(sel) : Promise.resolve(undefined)),
              }
            },
          }, TimelineSeat))
        })
        // 首页背景：和官方鲸鱼层一样，画在对话内容之下。
        ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
          name: 'conversation.hero.frame',
          id: 'xiaojun-timeline',
        }, TimelineHero))
      },
    }
  },
})
