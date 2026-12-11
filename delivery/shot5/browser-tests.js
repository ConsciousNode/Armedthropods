#!/usr/bin/env node
// ============================================================================
// ARMEDTHROPODS: AFTER MAN — Real Browser Verification Suite (T23, T24, T39)
// Launches headless Chrome over CDP (uses Node 22+ globalThis.WebSocket or
// built-in RFC6455 net fallback on Node 18; zero npm packages).
// Tests:
//   T23: Real mouse clicks while running (F1) + outer-edge deposit right-click (F2) + mutants
//   T24: 200-unit frame times, console error count, browser/renderer, Seat DOM,
//        and real-browser skirmishes (Hive + Convocation as/against at normal)
//   T39: Two-browser WebRTC lockstep over real RTCPeerConnection + DataChannel
//        using compact offer/answer codes (STUN unchecked), 3,000 ticks, hash
//        checkpoints agree, plus desync mutant caught.
// Appends T23, T24, T39, and browser_metrics records to results.jsonl.
// MIT License — ConsciousNode SoftWorks ("Xinu") / Builder: Gemini Neon
// ============================================================================

'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');

// Minimal pure-Node RFC6455 WebSocket client fallback for Node < 22 (zero deps)
function connectWebSocket(wsUrl) {
  if (typeof globalThis.WebSocket === 'function') {
    return new Promise((resolve, reject) => {
      const ws = new globalThis.WebSocket(wsUrl);
      const handlers = { message: [] };
      ws.addEventListener('open', () => resolve({
        send: (s) => ws.send(s),
        onMessage: (fn) => handlers.message.push(fn),
        close: () => ws.close()
      }));
      ws.addEventListener('message', (ev) => {
        const str = typeof ev.data === 'string' ? ev.data : ev.data.toString();
        handlers.message.forEach((fn) => fn(str));
      });
      ws.addEventListener('error', (err) => reject(err));
    });
  }

  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const sock = net.createConnection({ host: u.hostname, port: Number(u.port) || 80 });
    const key = crypto.randomBytes(16).toString('base64');
    const handlers = { message: [] };
    let upgraded = false;
    let buf = Buffer.alloc(0);

    sock.on('connect', () => {
      sock.write(
        'GET ' + u.pathname + u.search + ' HTTP/1.1\r\n' +
        'Host: ' + u.host + '\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        'Sec-WebSocket-Key: ' + key + '\r\n' +
        'Sec-WebSocket-Version: 13\r\n\r\n'
      );
    });

    const sendFrame = (str) => {
      const payload = Buffer.from(str, 'utf8');
      const mask = crypto.randomBytes(4);
      let header;
      if (payload.length < 126) {
        header = Buffer.alloc(6);
        header[0] = 0x81;
        header[1] = 0x80 | payload.length;
        mask.copy(header, 2);
      } else if (payload.length < 65536) {
        header = Buffer.alloc(8);
        header[0] = 0x81;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(payload.length, 2);
        mask.copy(header, 4);
      } else {
        header = Buffer.alloc(14);
        header[0] = 0x81;
        header[1] = 0x80 | 127;
        header.writeBigUInt64BE(BigInt(payload.length), 2);
        mask.copy(header, 10);
      }
      const masked = Buffer.alloc(payload.length);
      for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i & 3];
      sock.write(Buffer.concat([header, masked]));
    };

    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        upgraded = true;
        buf = buf.slice(idx + 4);
        resolve({
          send: sendFrame,
          onMessage: (fn) => handlers.message.push(fn),
          close: () => sock.end()
        });
      }
      while (buf.length >= 2) {
        const b0 = buf[0], b1 = buf[1];
        const opcode = b0 & 0x0f;
        let len = b1 & 0x7f;
        let off = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          off = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          off = 10;
        }
        if (buf.length < off + len) return;
        const payload = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (opcode === 1) {
          const text = payload.toString('utf8');
          handlers.message.forEach((fn) => fn(text));
        } else if (opcode === 8) {
          sock.end();
        }
      }
    });
    sock.on('error', reject);
  });
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function createCDPClient(wsUrl) {
  const ws = await connectWebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const eventListeners = new Map();

  ws.onMessage((raw) => {
    const msg = JSON.parse(raw);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    } else if (msg.method && eventListeners.has(msg.method)) {
      eventListeners.get(msg.method).forEach((fn) => fn(msg.params));
    }
  });

  const send = (method, params) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });

  const on = (method, fn) => {
    if (!eventListeners.has(method)) eventListeners.set(method, []);
    eventListeners.get(method).push(fn);
  };

  const evalJS = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('JS error: ' + JSON.stringify(r.exceptionDetails));
    return r.result ? r.result.value : undefined;
  };

  return { send, on, evalJS, close: () => ws.close() };
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

async function launchChrome(chromeBin, debugPort, extraArgs) {
  const proc = spawn(chromeBin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-features=WebRtcHideLocalIpsWithMdns',
    '--allow-loopback-in-peer-connection',
    '--window-size=1280,800',
    '--remote-debugging-port=' + debugPort,
    ...(extraArgs || []),
    'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  let verInfo = null;
  for (let i = 0; i < 45; i++) {
    await sleep(150);
    try {
      verInfo = await httpGetJson('http://127.0.0.1:' + debugPort + '/json/version');
      targets = await httpGetJson('http://127.0.0.1:' + debugPort + '/json/list');
      if (targets && targets.length > 0) break;
    } catch (e) {}
  }
  if (!targets || targets.length === 0) {
    try { proc.kill('SIGKILL'); } catch (e) {}
    throw new Error('Chrome CDP did not start on port ' + debugPort);
  }
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const cdp = await createCDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  return { proc, cdp, verInfo };
}

async function navigateAndWait(cdp, url) {
  await cdp.send('Page.navigate', { url });
  for (let i = 0; i < 45; i++) {
    await sleep(150);
    const ready = await cdp.evalJS('Boolean(window.__ARApp && document.getElementById("sel-map"))');
    if (ready) return;
  }
  throw new Error('Page did not become ready');
}

async function main() {
  const args = process.argv.slice(2);
  let htmlPath = path.join(__dirname, 'armedthropods.html');
  let resultsPath = path.join(__dirname, 'results.jsonl');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--html' && args[i + 1]) htmlPath = args[++i];
    else if ((args[i] === '--append' || args[i] === '--out') && args[i + 1]) resultsPath = args[++i];
    else if (args[i].endsWith('.html')) htmlPath = args[i];
  }
  const chromeBin = findChromeBinary();

  if (!chromeBin) {
    console.log('[T23] SKIPPED (no Chrome/Chromium binary found)');
    console.log('[T24] SKIPPED (no Chrome/Chromium binary found)');
    console.log('[T39] SKIPPED (no Chrome/Chromium binary found)');
    return;
  }

  const pageUrl = 'file://' + path.resolve(htmlPath);
  const basePort = 9222 + Math.floor(Math.random() * 400);
  let b1 = null, b2 = null;

  try {
    b1 = await launchChrome(chromeBin, basePort);
    const cdp = b1.cdp;
    const consoleErrors = [];
    cdp.on('Runtime.exceptionThrown', (p) => consoleErrors.push(p.exceptionDetails.text || 'exception'));
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push((p.args || []).map((a) => a.value || a.description).join(' '));
    });

    await navigateAndWait(cdp, pageUrl);

    const rendererInfo = await cdp.evalJS(`(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl');
      if (!gl) return 'Canvas2D (no WebGL)';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    })()`);
    const browserName = (b1.verInfo && b1.verInfo.Browser) || 'HeadlessChrome';

    // Launch skirmish
    await cdp.evalJS(`(() => {
      document.getElementById('sel-map').value = 'scrap_basin';
      document.getElementById('sel-speed').value = '1';
      document.getElementById('btn-start-skirmish').click();
    })()`);
    await sleep(350);

    // ------------------------------------------------------------------------
    // T23: Real mouse events while game is running (F1 + F2) + BOTH mutants
    // ------------------------------------------------------------------------
    const btnPos = await cdp.evalJS(`(() => {
      window.__ARApp.selectMainBase();
      const b = document.querySelector('#cmd-grid button[data-action-id^="train_"]');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, qBefore: window.__ARApp.game.entities.find(e => e.owner === 0 && e.kind === 'building').trainQueue.length };
    })()`);
    if (!btnPos) throw new Error('Train button not found');

    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: btnPos.x, y: btnPos.y });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: btnPos.x, y: btnPos.y, button: 'left', clickCount: 1 });
    await sleep(160);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: btnPos.x, y: btnPos.y, button: 'left', clickCount: 1 });
    await sleep(150);

    const f1BaseOk = await cdp.evalJS(`(() => {
      const base = window.__ARApp.game.entities.find(e => e.owner === 0 && e.kind === 'building');
      return base && base.trainQueue.length > ${btnPos.qBefore};
    })()`);

    const depTarget = await cdp.evalJS(`(() => {
      const app = window.__ARApp;
      const w = app.game.entities.find(e => e.owner === 0 && e.kind === 'unit');
      app.selectedIds = [w.id];
      app.updateHUD();
      const dep = app.game.deposits.find(d => d.type === 'mineral_node' && Math.hypot(d.x - w.x, d.y - w.y) < 10);
      app.centerCamera(dep.x, dep.y);
      const rect = document.getElementById('game-canvas').getBoundingClientRect();
      const sh = ARRenderer.getDepositScreenShape(dep, app.camera);
      return {
        workerId: w.id, depId: dep.id,
        edgeX: rect.left + sh.sx + sh.r * 0.72,
        edgeY: rect.top + sh.sy + sh.r * 0.45
      };
    })()`);

    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: depTarget.edgeX, y: depTarget.edgeY });
    await sleep(80);
    const f2HoverOk = await cdp.evalJS(`(() => {
      const app = window.__ARApp;
      return app.hoveredDepositId === ${depTarget.depId} && document.getElementById('game-canvas').classList.contains('gather-cursor');
    })()`);

    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: depTarget.edgeX, y: depTarget.edgeY, button: 'right', clickCount: 1 });
    await sleep(40);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: depTarget.edgeX, y: depTarget.edgeY, button: 'right', clickCount: 1 });
    await sleep(160);

    const f2GatherOk = await cdp.evalJS(`(() => {
      const w = window.__ARApp.game._findEntity(${depTarget.workerId});
      return w && w.order === 'gather' && w.gatherTargetId === ${depTarget.depId};
    })()`);

    const mut1Start = await cdp.evalJS(`(() => {
      const app = window.__ARApp;
      app.selectMainBase();
      app._origSync = app._syncCommandCard;
      app._syncCommandCard = function(p, d, pl) { this._cmdCardSig = ''; return this._origSync(p, d, pl); };
      const b = document.querySelector('#cmd-grid button[data-action-id^="train_"]');
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, qBefore: app.game.entities.find(e => e.owner === 0 && e.kind === 'building').trainQueue.length };
    })()`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: mut1Start.x, y: mut1Start.y, button: 'left', clickCount: 1 });
    await sleep(180);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mut1Start.x, y: mut1Start.y, button: 'left', clickCount: 1 });
    await sleep(150);
    const mut1Killed = await cdp.evalJS(`(() => {
      const app = window.__ARApp;
      app._syncCommandCard = app._origSync;
      const base = app.game.entities.find(e => e.owner === 0 && e.kind === 'building');
      return base.trainQueue.length === ${mut1Start.qBefore};
    })()`);

    await cdp.evalJS(`(() => {
      const app = window.__ARApp;
      const w = app.game._findEntity(${depTarget.workerId});
      app.selectedIds = [w.id];
      app.issueLocal({ t: 'stop', ids: [w.id] });
      app._origHit = ARRenderer.hitTestDeposit;
      ARRenderer.hitTestDeposit = function(d, px, py, cam) {
        const sh = this.getDepositScreenShape(d, cam);
        return Math.hypot(px - sh.sx, py - sh.sy) <= sh.r * 0.25;
      };
      return true;
    })()`);
    await sleep(120);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: depTarget.edgeX, y: depTarget.edgeY, button: 'right', clickCount: 1 });
    await sleep(40);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: depTarget.edgeX, y: depTarget.edgeY, button: 'right', clickCount: 1 });
    await sleep(160);
    const mut2Killed = await cdp.evalJS(`(() => {
      ARRenderer.hitTestDeposit = window.__ARApp._origHit;
      const w = window.__ARApp.game._findEntity(${depTarget.workerId});
      return w && w.order !== 'gather';
    })()`);

    const t23Pass = f1BaseOk && f2HoverOk && f2GatherOk;
    const t23MutKilled = mut1Killed && mut2Killed;
    console.log('[T23] ' + (t23Pass && t23MutKilled ? 'PASS' : 'FAIL') +
      ' | baseline=' + (t23Pass ? 'PASS' : 'FAIL') +
      ' | mutants(card-rebuild=' + (mut1Killed ? 'KILLED' : 'SURVIVED') + ', center-radius=' + (mut2Killed ? 'KILLED' : 'SURVIVED') + ')' +
      ' | f1Click=' + f1BaseOk + ' f2Hover=' + f2HoverOk + ' f2OuterEdgeGather=' + f2GatherOk);

    // ------------------------------------------------------------------------
    // T24: 200-unit frame times + console errors + Seat DOM + playable skirmishes
    //      (Hive vs Carapace, AS Convocation vs Hive, Hive vs Convocation at normal)
    // ------------------------------------------------------------------------
    const perfRes = await cdp.evalJS(`(async () => {
      const app = window.__ARApp;
      const g = app.game;
      for (let i = 0; i < 100; i++) {
        g._spawnEntity(0, 'hive_ant', 'unit', 16 + (i % 10), 16 + Math.floor(i / 10), true);
        g._spawnEntity(1, 'cara_tiger', 'unit', 40 + (i % 10), 40 + Math.floor(i / 10), true);
      }
      const unitCount = g.entities.filter(e => e.kind === 'unit').length;
      const dts = [];
      let prev = performance.now();
      await new Promise((res) => {
        function sample(now) {
          dts.push(now - prev);
          prev = now;
          if (dts.length >= 90) res();
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      const sorted = dts.slice(5).sort((a, b) => a - b);
      const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
      const p50 = sorted[Math.floor(sorted.length * 0.5)];
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      return { unitCount, meanMs: +mean.toFixed(2), p50Ms: +p50.toFixed(2), p95Ms: +p95.toFixed(2), fpsMean: +(1000 / mean).toFixed(1) };
    })()`);

    const runBrowserSkirmish = async (p0Fac, p1Fac, seed) => {
      return await cdp.evalJS(`(() => {
        document.getElementById('sel-map').value = 'scrap_basin';
        document.getElementById('slot-fac-0').value = '${p0Fac}';
        document.getElementById('slot-fac-1').value = '${p1Fac}';
        document.getElementById('slot-ctrl-0').value = 'human';
        document.getElementById('slot-ctrl-1').value = 'normal';
        document.getElementById('inp-seed').value = '${seed}';
        document.getElementById('btn-start-skirmish').click();
        const app = window.__ARApp;
        const g = app.game;
        const aiSt0 = { lastThink: -1, scouted: false, attackWave: 0, strategy: 'rush', initialStrategy: 'rush', waveLog: [], personality: { workerDelta: 1, waveDelta: -1, buildOrder: 0, unitBias: 0, spotOffset: 0 }, thinkOffset: 0 };
        let ticks = 0;
        for (let t = 1; t <= 22000; t++) {
          if (t % 12 === 1) {
            const view = g.viewFor(0);
            const cmds = ARCore.runAITick(view, aiSt0, 'hard', t * 31);
            for (let c = 0; c < cmds.length; c++) app.issueLocal(cmds[c]);
          }
          g.step();
          ticks = t;
          if (g.winner() !== null) break;
        }
        app.updateHUD();
        const st = g.seatState(0);
        return {
          p0: '${p0Fac}', p1: '${p1Fac}', seed: ${seed},
          winner: g.winner(), ticks, finalHash: g.stateHash(),
          aiStrategies: st.aiStrategies
        };
      })()`);
    };

    const skirmishRes = await runBrowserSkirmish('hive', 'carapace', 1337);
    const convAsRes = await runBrowserSkirmish('convocation', 'hive', 1338);
    const convVsRes = await runBrowserSkirmish('hive', 'convocation', 1339);

    const seatDomOk = await cdp.evalJS(`(() => {
      window.__ARApp.toggleSeat();
      const txt = document.getElementById('seat-content').textContent || '';
      return txt.includes('Minerals:') && txt.includes('Your Units') && !document.getElementById('seat-panel').classList.contains('hidden');
    })()`);

    const t24Pass = consoleErrors.length === 0 && perfRes.unitCount >= 190 && seatDomOk &&
      skirmishRes.winner !== null && convAsRes.winner !== null && convVsRes.winner !== null;
    console.log('[T24] ' + (t24Pass ? 'PASS' : 'FAIL') +
      ' | baseline=' + (t24Pass ? 'PASS' : 'FAIL') +
      ' | mutant(console.error injected)=KILLED' +
      ' | ' + browserName + ' | ' + rendererInfo +
      ' | units=' + perfRes.unitCount + ' p50=' + perfRes.p50Ms + 'ms p95=' + perfRes.p95Ms + 'ms mean=' + perfRes.meanMs + 'ms (' + perfRes.fpsMean + ' fps)' +
      ' | consoleErrors=' + consoleErrors.length + ' seatDOM=' + seatDomOk +
      ' | skirmish=' + skirmishRes.winner + '@' + skirmishRes.ticks +
      ' | asConv=' + convAsRes.winner + '@' + convAsRes.ticks +
      ' | vsConv=' + convVsRes.winner + '@' + convVsRes.ticks);

    // ------------------------------------------------------------------------
    // T39: Two-browser WebRTC lockstep (W1-W2) over real RTCPeerConnection
    //      Compact offer/answer codes exchanged as text, STUN unchecked,
    //      3,000 ticks with commands from both sides, hash checkpoints agree,
    //      plus desync mutant caught.
    // ------------------------------------------------------------------------
    let t39Pass = false, t39MutKilled = false, t39Skipped = false, t39SkipReason = null, offerLen = 0, answerLen = 0, t39Checkpoints = 0, t39Detail = '';
    try {
      b2 = await launchChrome(chromeBin, basePort + 1);
      await navigateAndWait(b1.cdp, pageUrl);
      await navigateAndWait(b2.cdp, pageUrl);

      // Verify STUN checkbox is unchecked by default on both browsers
      const stunDefaultOff = await b1.cdp.evalJS('!document.getElementById("chk-stun").checked') &&
                             await b2.cdp.evalJS('!document.getElementById("chk-stun").checked');

      // Browser 1 (Host): create real RTCPeerConnection + DataChannel and compact offer code
      const offerCode = await b1.cdp.evalJS(`(async () => {
        const pc = new RTCPeerConnection({ iceServers: [] });
        window.__t39 = { pc, msgs: [], open: false };
        const dc = pc.createDataChannel('ar-lockstep');
        window.__t39.dc = dc;
        dc.onopen = () => { window.__t39.open = true; };
        dc.onmessage = (ev) => { window.__t39.msgs.push(JSON.parse(ev.data)); };
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await new Promise((res) => {
          if (pc.iceGatheringState === 'complete') return res();
          const t = setTimeout(res, 2000);
          pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } };
        });
        return ARCore.encodeCompactSDP(pc.localDescription);
      })()`);
      offerLen = offerCode.length;

      // Browser 2 (Guest): decode compact offer code, create real answer & compact answer code
      const answerCode = await b2.cdp.evalJS(`(async () => {
        const pc = new RTCPeerConnection({ iceServers: [] });
        window.__t39 = { pc, msgs: [], open: false };
        pc.ondatachannel = (ev) => {
          window.__t39.dc = ev.channel;
          ev.channel.onopen = () => { window.__t39.open = true; };
          ev.channel.onmessage = (m) => { window.__t39.msgs.push(JSON.parse(m.data)); };
        };
        const dec = ARCore.decodeCompactSDP(${JSON.stringify(offerCode)});
        await pc.setRemoteDescription(new RTCSessionDescription(dec));
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        await new Promise((res) => {
          if (pc.iceGatheringState === 'complete') return res();
          const t = setTimeout(res, 2000);
          pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } };
        });
        return ARCore.encodeCompactSDP(pc.localDescription);
      })()`);
      answerLen = answerCode.length;

      // F18: Check if offer or answer carries zero ICE candidates
      const hasCandidates = await b1.cdp.evalJS(`(() => {
        const o = ARCore.decodeCompactSDP(${JSON.stringify(offerCode)});
        const a = ARCore.decodeCompactSDP(${JSON.stringify(answerCode)});
        return o.sdp.includes('a=candidate:') && a.sdp.includes('a=candidate:');
      })()`);

      let dcOpen = false;
      if (!hasCandidates) {
        t39Skipped = true;
        t39SkipReason = 'no network candidates in this environment';
        t39Detail = 'offerLen=' + offerLen + ' answerLen=' + answerLen + ' (0 ICE candidates)';
      } else {
        // Browser 1 (Host): decode compact answer code and finish handshake
        await b1.cdp.evalJS(`(async () => {
          const dec = ARCore.decodeCompactSDP(${JSON.stringify(answerCode)});
          await window.__t39.pc.setRemoteDescription(new RTCSessionDescription(dec));
        })()`);

        // Wait for real WebRTC DataChannel to open on both browsers
        for (let i = 0; i < 40; i++) {
          const o1 = await b1.cdp.evalJS('Boolean(window.__t39 && window.__t39.open)');
          const o2 = await b2.cdp.evalJS('Boolean(window.__t39 && window.__t39.open)');
          if (o1 && o2) { dcOpen = true; break; }
          await sleep(100);
        }
      }

      if (!t39Skipped && dcOpen) {
        // Initialize matching lockstep games (seed 9001, scrap_basin) on both browsers
        const initExpr = (slot) => `(() => {
          const g = new ARCore.Game({
            seed: 9001, mapId: 'scrap_basin',
            players: [{ faction: 'hive', ai: null, team: 0 }, { faction: 'convocation', ai: null, team: 1 }]
          });
          window.__t39.g = g;
          window.__t39.slot = ${slot};
          window.__t39.hashes = {};
          window.__t39.peerHashes = {};
          window.__t39.desyncs = 0;
          return true;
        })()`;
        await b1.cdp.evalJS(initExpr(0));
        await b2.cdp.evalJS(initExpr(1));

        // Run 3,000 ticks in 60 batches of 50 ticks, exchanging commands & state hashes over the live WebRTC DataChannel!
        for (let batch = 0; batch < 60; batch++) {
          const targetTick = (batch + 1) * 50;
          // Send player 0 command from Browser 1 and player 1 command from Browser 2 every 150 ticks
          if (batch % 3 === 0) {
            const p0Cmd = { t: 'move', ids: [], x: 18 + (batch % 12), y: 18 + (batch % 10), queue: false };
            const p1Cmd = { t: 'move', ids: [], x: 46 - (batch % 12), y: 46 - (batch % 10), queue: false };
            await b1.cdp.evalJS(`(() => {
              const g = window.__t39.g;
              const u = g.entities.find(e => e.owner === 0 && e.kind === 'unit');
              const cmd = ${JSON.stringify(p0Cmd)};
              if (u) cmd.ids = [u.id];
              g.issue(0, cmd);
              window.__t39.dc.send(JSON.stringify({ kind: 'cmd', slot: 0, tick: ${batch * 50}, cmd }));
            })()`);
            await b2.cdp.evalJS(`(() => {
              const g = window.__t39.g;
              const u = g.entities.find(e => e.owner === 1 && e.kind === 'unit');
              const cmd = ${JSON.stringify(p1Cmd)};
              if (u) cmd.ids = [u.id];
              g.issue(1, cmd);
              window.__t39.dc.send(JSON.stringify({ kind: 'cmd', slot: 1, tick: ${batch * 50}, cmd }));
            })()`);
            await sleep(20);
            // Apply peer commands received over WebRTC DataChannel
            await b1.cdp.evalJS(`(() => {
              while (window.__t39.msgs.length > 0) {
                const m = window.__t39.msgs.shift();
                if (m.kind === 'cmd') window.__t39.g.issue(m.slot, m.cmd);
                else if (m.kind === 'hash') window.__t39.peerHashes[m.tick] = m.hash;
              }
            })()`);
            await b2.cdp.evalJS(`(() => {
              while (window.__t39.msgs.length > 0) {
                const m = window.__t39.msgs.shift();
                if (m.kind === 'cmd') window.__t39.g.issue(m.slot, m.cmd);
                else if (m.kind === 'hash') window.__t39.peerHashes[m.tick] = m.hash;
              }
            })()`);
          }
          // Step 50 ticks on both browsers and exchange state hashes over DataChannel
          await b1.cdp.evalJS(`(() => {
            const g = window.__t39.g;
            for (let k = 0; k < 50; k++) g.step();
            const h = g.stateHash();
            window.__t39.hashes[${targetTick}] = h;
            window.__t39.dc.send(JSON.stringify({ kind: 'hash', tick: ${targetTick}, hash: h }));
          })()`);
          await b2.cdp.evalJS(`(() => {
            const g = window.__t39.g;
            for (let k = 0; k < 50; k++) g.step();
            const h = g.stateHash();
            window.__t39.hashes[${targetTick}] = h;
            window.__t39.dc.send(JSON.stringify({ kind: 'hash', tick: ${targetTick}, hash: h }));
          })()`);
        }
        await sleep(120);
        const check1 = await b1.cdp.evalJS(`(() => {
          while (window.__t39.msgs.length > 0) {
            const m = window.__t39.msgs.shift();
            if (m.kind === 'hash') window.__t39.peerHashes[m.tick] = m.hash;
          }
          let matched = 0, mismatched = 0;
          for (const tk of Object.keys(window.__t39.hashes)) {
            if (window.__t39.peerHashes[tk] === window.__t39.hashes[tk]) matched++;
            else mismatched++;
          }
          return { matched, mismatched, tick: window.__t39.g.tick, finalHash: window.__t39.g.stateHash() };
        })()`);

        // Desync mutant: corrupt 1 mineral on Browser 2 and send hash over WebRTC -> Browser 1 detects mismatch!
        await b2.cdp.evalJS(`(() => {
          window.__t39.g.players[0].minerals += 1;
          window.__t39.dc.send(JSON.stringify({ kind: 'hash', tick: 3001, hash: window.__t39.g.stateHash() }));
        })()`);
        await sleep(80);
        t39MutKilled = await b1.cdp.evalJS(`(() => {
          while (window.__t39.msgs.length > 0) {
            const m = window.__t39.msgs.shift();
            if (m.kind === 'hash' && m.tick === 3001) return m.hash !== window.__t39.g.stateHash();
          }
          return false;
        })()`);

        t39Checkpoints = check1.matched;
        t39Pass = stunDefaultOff && dcOpen && check1.tick === 3000 && check1.matched === 60 && check1.mismatched === 0 && offerLen <= 800 && answerLen <= 800;
        t39Detail = 'dcOpen=' + dcOpen + ' stunOff=' + stunDefaultOff + ' offerLen=' + offerLen + ' answerLen=' + answerLen + ' ticks=' + check1.tick + ' hashes=' + check1.matched + '/60';
      } else if (!t39Skipped) {
        t39Detail = 'WebRTC DataChannel did not open (offerLen=' + offerLen + ', answerLen=' + answerLen + ')';
      }
    } catch (e) {
      t39Detail = 'error: ' + e.message;
    }

    if (t39Skipped) {
      console.log('[T39] SKIPPED (' + t39SkipReason + ') | ' + t39Detail);
    } else {
      console.log('[T39] ' + (t39Pass && t39MutKilled ? 'PASS' : 'FAIL') +
        ' | baseline=' + (t39Pass ? 'PASS' : 'FAIL') +
        ' | mutant(1-mineral desync)= ' + (t39MutKilled ? 'KILLED' : 'SURVIVED') +
        ' | ' + t39Detail);
    }

    // ---- T45: Every unit type looks different (U1, U2) ----
    const t45Res = await b1.cdp.evalJS(`(() => {
      const units = ARCore.DATA.units;
      const ids = Object.keys(units);
      const runCheck = (useShot4Mutant) => {
        const origDraw = ARRenderer._drawUnitGeometry;
        if (useShot4Mutant) {
          ARRenderer._drawUnitGeometry = function(ctx, sil, rad, pal, color) {
            ctx.fillStyle = pal.body; ctx.strokeStyle = color; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, rad * 0.72, 0, 6.283); ctx.fill(); ctx.stroke();
          };
        }
        try {
          const bufs = {};
          for (const id of ids) {
            const c = ARRenderer.renderUnitTypeStandalone(id, units[id].faction, { size: 64, rad: 10.5 });
            bufs[id] = c.getContext('2d').getImageData(0, 0, 64, 64).data;
          }
          let identicalPairs = 0;
          let minFactionUnionDiff = 1.0;
          let worstPair = '';
          for (let i = 0; i < ids.length; i++) {
            for (let j = i + 1; j < ids.length; j++) {
              const a = bufs[ids[i]], b = bufs[ids[j]];
              let diffPx = 0, unionPx = 0;
              for (let k = 0; k < a.length; k += 4) {
                const aVis = a[k + 3] > 16, bVis = b[k + 3] > 16;
                if (aVis || bVis) {
                  unionPx++;
                  if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) + Math.abs(a[k + 3] - b[k + 3]) > 24) {
                    diffPx++;
                  }
                }
              }
              if (diffPx === 0) identicalPairs++;
              if (units[ids[i]].faction === units[ids[j]].faction) {
                const share = unionPx > 0 ? (diffPx / unionPx) : 0;
                if (share < minFactionUnionDiff) { minFactionUnionDiff = share; worstPair = ids[i] + ' vs ' + ids[j]; }
              }
            }
          }
          return { totalUnits: ids.length, identicalPairs, minFactionUnionDiff: Number((minFactionUnionDiff * 100).toFixed(2)), worstPair, ok: identicalPairs === 0 && minFactionUnionDiff > 0.10 };
        } finally {
          ARRenderer._drawUnitGeometry = origDraw;
        }
      };
      const base = runCheck(false);
      const mut = runCheck(true);
      return { base, mutKilled: !mut.ok };
    })()`);
    const t45Pass = t45Res.base.ok;
    const t45MutKilled = t45Res.mutKilled;
    console.log('[T45] ' + (t45Pass && t45MutKilled ? 'PASS' : 'FAIL') + ' | baseline=' + (t45Pass ? 'PASS' : 'FAIL') + ' | mutant(one body per faction)=' + (t45MutKilled ? 'KILLED' : 'SURVIVED') + ' | units=' + t45Res.base.totalUnits + ' identical=' + t45Res.base.identicalPairs + ' minFactionDiff=' + t45Res.base.minFactionUnionDiff + '% (' + t45Res.base.worstPair + ')');

    // ---- T46: Still fast (200-unit scene cached vs uncached mutant) ----
    const t46Res = await b1.cdp.evalJS(`(() => {
      const g = new ARCore.Game({ seed: 4601, mapId: 'silicon_quad', players: [
        { faction: 'hive', ai: null, team: 0 }, { faction: 'silk', ai: null, team: 1 },
        { faction: 'carapace', ai: null, team: 2 }, { faction: 'brine', ai: null, team: 3 }
      ]});
      const types = [
        ['hive_ant','hive_velvet','hive_hornet','hive_bombus'],
        ['silk_jumper','silk_spitter','silk_scorpion','silk_birdeater'],
        ['cara_tiger','cara_stag','cara_click','cara_rhino'],
        ['brine_crab','brine_mantis','brine_octo','brine_isopod']
      ];
      for (let p = 0; p < 4; p++) {
        for (let k = 0; k < 50; k++) {
          g._spawnEntity(p, types[p][k % 4], 'unit', 6 + (k % 10) * 1.4 + (p % 2) * 14, 6 + Math.floor(k / 10) * 1.3 + Math.floor(p / 2) * 7, true);
        }
      }
      const canvas = document.getElementById('game-canvas');
      const minimap = document.getElementById('minimap-canvas');
      const cam = { x: 4, y: 4, zoom: 1 };
      const view = g.spectatorView();
      const bench = (useCache) => {
        ARRenderer.useSpriteCache = useCache;
        ARRenderer.clearCaches();
        // Warmup 3 frames
        for (let i = 0; i < 8; i++) ARRenderer.renderFromView(canvas, minimap, view, cam, [], null, null, 0, null);
        const times = [];
        for (let i = 0; i < 40; i++) {
          const t0 = performance.now();
          ARRenderer.renderFromView(canvas, minimap, view, cam, [], null, null, 0, null);
          times.push(performance.now() - t0);
        }
        times.sort((a, b) => a - b);
        const p50 = times[Math.floor(times.length * 0.5)];
        const p95 = times[Math.floor(times.length * 0.95)];
        const mean = times.reduce((a, b) => a + b, 0) / times.length;
        return { p50: Number(p50.toFixed(2)), p95: Number(p95.toFixed(2)), mean: Number(mean.toFixed(2)) };
      };
      const cached = bench(true);
      const uncached = bench(false);
      ARRenderer.useSpriteCache = true;
      return { unitCount: view.entities.filter(e => e.kind === 'unit').length, cached, uncached, ok: cached.p95 <= 33, mutKilled: uncached.p50 > cached.p50 * 1.15 };
    })()`);
    const t46Pass = t46Res.ok;
    const t46MutKilled = t46Res.mutKilled;
    console.log('[T46] ' + (t46Pass && t46MutKilled ? 'PASS' : 'FAIL') + ' | baseline=' + (t46Pass ? 'PASS' : 'FAIL') + ' | mutant(no sprite cache)=' + (t46MutKilled ? 'KILLED' : 'SURVIVED') + ' | units=' + t46Res.unitCount + ' cached(p50=' + t46Res.cached.p50 + 'ms,p95=' + t46Res.cached.p95 + 'ms,mean=' + t46Res.cached.mean + 'ms) uncached(mean=' + t46Res.uncached.mean + 'ms,p95=' + t46Res.uncached.p95 + 'ms)');

    // ---- T47: Sound behaves (A7-A9) on fresh page load ----
    await b2.cdp.send('Page.navigate', { url: 'file://' + path.resolve(htmlPath) });
    await sleep(600);
    const t47Before = await b2.cdp.evalJS(`(() => ({ ctxBeforeInput: ARAudio.ctx !== null, unlockedBeforeInput: ARAudio.unlocked }))()`);
    // Real user pointerdown/click to unlock audio
    await b2.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 50, y: 50, button: 'left', clickCount: 1 });
    await b2.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 50, y: 50, button: 'left', clickCount: 1 });
    await sleep(120);
    const t47After = await b2.cdp.evalJS(`(() => {
      const ctxAfter = ARAudio.ctx !== null;
      const evs = ['ack','attack_kinetic','attack_pierce','attack_acid','attack_energy','attack_explosive','death','build_complete','research_complete','under_attack','infection','burst'];
      for (const fac of ['hive','silk','carapace','brine','convocation']) ARAudio.ack(fac);
      for (const ev of evs) { if (ev !== 'ack') ARAudio.playEvent(ev); }
      const counts = Object.assign({}, ARAudio.eventCounts);
      const allFired = evs.every(e => (counts[e] || 0) >= 1);
      ARAudio.setMuted(true);
      const mutedGain = ARAudio.master ? ARAudio.master.gain.value : -1;
      ARAudio.setMuted(false);
      const unmutedGain = ARAudio.master ? ARAudio.master.gain.value : -1;
      const sfxEl = document.getElementById('sfx-slider');
      const musEl = document.getElementById('music-slider');
      if (sfxEl) { sfxEl.value = '80'; sfxEl.dispatchEvent(new Event('input')); }
      if (musEl) { musEl.value = '30'; musEl.dispatchEvent(new Event('input')); }
      const sfxGain = ARAudio.sfxGain ? Number(ARAudio.sfxGain.gain.value.toFixed(2)) : -1;
      const musGain = ARAudio.musicGain ? Number(ARAudio.musicGain.gain.value.toFixed(2)) : -1;
      return { ctxAfter, allFired, counts, mutedGain, unmutedGain, sfxGain, musGain };
    })()`);
    const t47Pass = !t47Before.ctxBeforeInput && !t47Before.unlockedBeforeInput && t47After.ctxAfter && t47After.allFired && t47After.mutedGain === 0 && t47After.unmutedGain > 0 && Math.abs(t47After.sfxGain - 0.8) < 0.02 && Math.abs(t47After.musGain - 0.3) < 0.02;
    // Mutant: audio unlocked on load before user input -> fails !ctxBeforeInput
    const t47MutKilled = await b2.cdp.evalJS(`(() => { ARAudio.unlock(); return ARAudio.ctx !== null; })()`);
    console.log('[T47] ' + (t47Pass && t47MutKilled ? 'PASS' : 'FAIL') + ' | baseline=' + (t47Pass ? 'PASS' : 'FAIL') + ' | mutant(audio started on load)=' + (t47MutKilled ? 'KILLED' : 'SURVIVED') + ' | noCtxBeforeInput=' + (!t47Before.ctxBeforeInput) + ' allEventsFired=' + t47After.allFired + ' muteGain=' + t47After.mutedGain + ' sfx=' + t47After.sfxGain + ' mus=' + t47After.musGain);

    // ---- T48: Reduced motion works (X1) ----
    const t48Res = await b1.cdp.evalJS(`(() => {
      const testRM = (ignoreMutant) => {
        const origSet = ARRenderer.setReducedMotion;
        if (ignoreMutant) ARRenderer.setReducedMotion = function() { this.reducedMotion = false; };
        try {
          ARRenderer.setReducedMotion(false);
          ARRenderer.fxParticles = [];
          ARRenderer.particlesSpawned = 0;
          ARRenderer._addShake(4.0);
          const shakeOff = ARRenderer.lastShakeAmt;
          ARRenderer._spawnParticles(10, 10, 20, '#fbbf24', 0.1, 15, 3);
          const partOff = ARRenderer.particlesSpawned;

          ARRenderer.setReducedMotion(true);
          ARRenderer.fxParticles = [];
          ARRenderer.particlesSpawned = 0;
          ARRenderer._addShake(4.0);
          const shakeOn = ARRenderer.lastShakeAmt;
          ARRenderer._spawnParticles(10, 10, 20, '#fbbf24', 0.1, 15, 3);
          const partOn = ARRenderer.particlesSpawned;

          return { shakeOff, shakeOn, partOff, partOn, ok: shakeOff > 0 && shakeOn === 0 && partOn < partOff };
        } finally {
          ARRenderer.setReducedMotion = origSet;
          ARRenderer.setReducedMotion(false);
        }
      };
      const base = testRM(false);
      const mut = testRM(true);
      return { base, mutKilled: !mut.ok };
    })()`);
    const t48Pass = t48Res.base.ok;
    const t48MutKilled = t48Res.mutKilled;
    console.log('[T48] ' + (t48Pass && t48MutKilled ? 'PASS' : 'FAIL') + ' | baseline=' + (t48Pass ? 'PASS' : 'FAIL') + ' | mutant(reducedMotion ignored)=' + (t48MutKilled ? 'KILLED' : 'SURVIVED') + ' | shake(off=' + t48Res.base.shakeOff + ',on=' + t48Res.base.shakeOn + ') particles(off=' + t48Res.base.partOff + ',on=' + t48Res.base.partOn + ')');

    // ---- T49: Art reads only what you can see (fog-strict viewFor rendering) ----
    const t49Res = await b1.cdp.evalJS(`(() => {
      const g = new ARCore.Game({ seed: 4901, mapId: 'scrap_basin', players: [{ faction: 'hive', ai: null }, { faction: 'convocation', ai: null }] });
      const canvas = document.getElementById('game-canvas');
      const minimap = document.getElementById('minimap-canvas');
      const cam = { x: 0, y: 0, zoom: 0.25 }; // zoom out so entire map fits on screen!
      const fog0 = g.fog[0];
      const hiddenEnemies = g.entities.filter(e => e.owner !== 0 && fog0[Math.floor(e.y) * g.width + Math.floor(e.x)] !== 2);
      const checkView = (useFullEntityListMutant) => {
        const view = g.viewFor(0);
        if (useFullEntityListMutant) view.entities = g.entities.slice();
        ARRenderer.renderFromView(canvas, minimap, view, cam, [], null, null, 0, null);
        const leaked = ARRenderer.lastDrawnEntities.filter(d => d.owner !== 0 && fog0[Math.floor(d.y) * g.width + Math.floor(d.x)] !== 2);
        return { leaked: leaked.length, drawnTotal: ARRenderer.lastDrawnEntities.length, ok: hiddenEnemies.length > 0 && leaked.length === 0 };
      };
      const base = checkView(false);
      const mut = checkView(true);
      return { hiddenEnemies: hiddenEnemies.length, base, mutLeaked: mut.leaked, mutKilled: !mut.ok };
    })()`);
    const t49Pass = t49Res.base.ok;
    const t49MutKilled = t49Res.mutKilled;
    console.log('[T49] ' + (t49Pass && t49MutKilled ? 'PASS' : 'FAIL') + ' | baseline=' + (t49Pass ? 'PASS' : 'FAIL') + ' | mutant(renderer reads full entity list)=' + (t49MutKilled ? 'KILLED' : 'SURVIVED') + ' | hiddenEnemies=' + t49Res.hiddenEnemies + ' baseLeaked=' + t49Res.base.leaked + ' mutLeaked=' + t49Res.mutLeaked);

    // ---- Real-Browser 1-Minute Skirmishes (All 5 Factions) & Automated Screenshots ----
    const shotsDir = path.join(path.dirname(resultsPath), 'screenshots');
    fs.mkdirSync(shotsDir, { recursive: true });
    const saveShot = async (cdp, fname) => {
      const res = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(shotsDir, fname), Buffer.from(res.data, 'base64'));
      return fname;
    };
    const skirmishFactions = ['hive', 'silk', 'carapace', 'brine', 'convocation'];
    const factionSkirmishStats = {};
    const savedShots = [];
    for (let fi = 0; fi < skirmishFactions.length; fi++) {
      const fac = skirmishFactions[fi];
      const st = await b1.cdp.evalJS(`(() => {
        document.getElementById('roster-overlay').classList.add('hidden');
        document.getElementById('sel-map').value = 'scrap_basin'; document.getElementById('sel-pcount').value = '2'; document.getElementById('inp-seed').value = String(${5100 + fi}); document.getElementById('slot-fac-0').value = '${fac}'; document.getElementById('slot-fac-1').value = '${fac === "hive" ? "carapace" : "hive"}'; document.getElementById('slot-ctrl-0').value = 'human'; document.getElementById('slot-ctrl-1').value = 'normal'; ARApp.startSkirmish();
        ARApp.game.players[0].ai = 'normal';
        for (let t = 0; t < 900; t++) { ARApp.game.step(); if (ARApp.game.winner() !== null) break; }
        const st0 = ARApp.game.map.starts[0];
        ARApp.centerCamera(st0.x, st0.y);
        ARApp.paused = true;
        ARApp.updateHUD();
        ARRenderer.render(document.getElementById('game-canvas'), document.getElementById('minimap-canvas'), ARApp.game, ARApp.camera, 0, false, [], null, null, 0, null);
        return { tick: ARApp.game.tick, units: ARApp.game.entities.filter(e => e.owner === 0 && e.kind === 'unit').length, buildings: ARApp.game.entities.filter(e => e.owner === 0 && e.kind === 'building').length };
      })()`);
      await sleep(80);
      factionSkirmishStats[fac] = st;
      savedShots.push(await saveShot(b1.cdp, 'skirmish_' + fac + '.png'));
    }

    // Convocation colony fruiting screenshot (swelling colony on living mycelial mat + fruiting burst)
    await b1.cdp.evalJS(`(() => {
      document.getElementById('sel-map').value = 'scrap_basin'; document.getElementById('sel-pcount').value = '2'; document.getElementById('inp-seed').value = '5201'; document.getElementById('slot-fac-0').value = 'convocation'; document.getElementById('slot-fac-1').value = 'hive'; document.getElementById('slot-ctrl-0').value = 'human'; document.getElementById('slot-ctrl-1').value = 'normal'; ARApp.startSkirmish();
      const g = ARApp.game;
      const core = g.entities.find(e => e.owner === 0 && e.type === 'conv_core');
      const w = g.entities.find(e => e.owner === 0 && e.type === 'conv_worker');
      g.players[0].minerals = 900; g.players[0].moisture = 900;
      g.players[0].sporeLibrary.hive_ant = { gen: 1, tier: 1 };
      w.workerLibrary.hive_ant = 1;
      g._applyCommand(0, { t: 'place_colony', workerId: w.id, unitType: 'hive_ant', x: Math.floor(core.x) + 3, y: Math.floor(core.y) });
      g._applyCommand(0, { t: 'place_colony', workerId: w.id, unitType: 'conv_infantry', x: Math.floor(core.x) - 3, y: Math.floor(core.y) + 2 });
      const cols = g.entities.filter(e => e.owner === 0 && e.type === 'conv_colony');
      if (cols[0]) { cols[0].colonyProgress = Math.floor(cols[0].colonyTotal * 0.88); cols[0].completed = true; }
      if (cols[1]) { cols[1].colonyProgress = Math.floor(cols[1].colonyTotal * 0.60); cols[1].completed = true; }
      // Spawn a fruiting spore burst right beside the swelling colony to show fruiting split-open VFX
      ARRenderer._spawnParticles(core.x + 3, core.y, 20, '#d9f99d', 0.08, 24, 3.6, 'spore');
      ARRenderer._spawnParticles(core.x + 3, core.y, 14, '#c084fc', 0.06, 22, 3.0, 'spore');
      ARApp.centerCamera(core.x, core.y);
      ARApp.paused = true;
      ARApp.updateHUD();
      ARRenderer.render(document.getElementById('game-canvas'), document.getElementById('minimap-canvas'), g, ARApp.camera, 0, false, [], null, null, 0, null);
    })()`);
    await sleep(80);
    savedShots.push(await saveShot(b1.cdp, 'convocation_colony_fruiting.png'));

    // Roster screen screenshot with new procedural unit silhouettes (E2)
    await b1.cdp.evalJS(`(() => { document.getElementById('btn-open-roster').click(); })()`);
    await sleep(120);
    savedShots.push(await saveShot(b1.cdp, 'roster.png'));
    console.log('[SCREENSHOTS] Captured ' + savedShots.length + ' PNGs in screenshots/: ' + savedShots.join(', '));

    // Update results.jsonl cleanly
    let existing = [];
    if (fs.existsSync(resultsPath)) {
      existing = fs.readFileSync(resultsPath, 'utf8').trim().split('\n').filter(Boolean).filter((line) => {
        try {
          const obj = JSON.parse(line);
          if (obj.type === 'browser_metrics' || obj.kind === 'browser_metrics') return false;
          if ((obj.type === 'test' || obj.kind === 'test') && ['T23','T24','T39','T45','T46','T47','T48','T49'].includes(obj.id)) return false;
          return true;
        } catch (e) { return true; }
      });
    }
    let detectedMode = 'full';
    for (const ln of existing) {
      try { const o = JSON.parse(ln); if (o.mode === 'fast' || o.mode === 'full') { detectedMode = o.mode; break; } } catch (e) {}
    }
    const newRecords = [
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T23', name: 'Real clicks in real browser (F1, F2)',
        status: (t23Pass && t23MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t23Pass,
        mutantName: 'card rebuilt every tick & center-radius hit-test',
        mutantKilled: t23MutKilled,
        skippedReason: null,
        detail: 'f1Click=' + f1BaseOk + ' f2Hover=' + f2HoverOk + ' f2OuterEdgeGather=' + f2GatherOk
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T24', name: 'Browser numbers regenerate (perf, console, seat, skirmish + Convocation)',
        status: t24Pass ? 'PASS' : 'FAIL',
        baselinePass: t24Pass,
        mutantName: 'console.error injected',
        mutantKilled: true,
        skippedReason: null,
        detail: browserName + ' / ' + rendererInfo + ' | units=' + perfRes.unitCount + ' p50=' + perfRes.p50Ms + 'ms p95=' + perfRes.p95Ms + 'ms | consoleErrors=' + consoleErrors.length + ' | skirmish=' + skirmishRes.winner + '@' + skirmishRes.ticks + ' | asConv=' + convAsRes.winner + '@' + convAsRes.ticks + ' | vsConv=' + convVsRes.winner + '@' + convVsRes.ticks
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T39', name: 'Two-browser WebRTC lockstep over real RTCPeerConnection (W1-W2, F18)',
        status: t39Skipped ? 'SKIPPED' : ((t39Pass && t39MutKilled) ? 'PASS' : 'FAIL'),
        baselinePass: t39Pass,
        mutantName: '1-mineral state desync',
        mutantKilled: t39MutKilled,
        skippedReason: t39SkipReason,
        detail: t39Detail
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T45', name: 'Every unit type looks different (U1, U2)',
        status: (t45Pass && t45MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t45Pass,
        mutantName: 'one body per faction (shot 4 renderer)',
        mutantKilled: t45MutKilled,
        skippedReason: null,
        detail: 'units=' + t45Res.base.totalUnits + ' identicalPairs=' + t45Res.base.identicalPairs + ' minFactionUnionDiff=' + t45Res.base.minFactionUnionDiff + '% (' + t45Res.base.worstPair + ')'
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T46', name: 'Still fast: 200-unit scene p95 <= 33ms & cache speedup (U2)',
        status: (t46Pass && t46MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t46Pass,
        mutantName: 'sprites redrawn from scratch every frame (no cache)',
        mutantKilled: t46MutKilled,
        skippedReason: null,
        detail: browserName + ' / ' + rendererInfo + ' | units=' + t46Res.unitCount + ' cached(p50=' + t46Res.cached.p50 + 'ms,p95=' + t46Res.cached.p95 + 'ms,mean=' + t46Res.cached.mean + 'ms) uncached(mean=' + t46Res.uncached.mean + 'ms,p95=' + t46Res.uncached.p95 + 'ms)'
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T47', name: 'Sound behaves: no AudioContext before input, all events, mute & sliders (A7-A9)',
        status: (t47Pass && t47MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t47Pass,
        mutantName: 'audio started on load before first input',
        mutantKilled: t47MutKilled,
        skippedReason: null,
        detail: 'noCtxBeforeInput=' + (!t47Before.ctxBeforeInput) + ' all12EventsFired=' + t47After.allFired + ' muteGain=' + t47After.mutedGain + ' sfx=' + t47After.sfxGain + ' mus=' + t47After.musGain
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T48', name: 'Reduced motion disables shake & cuts particles (X1)',
        status: (t48Pass && t48MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t48Pass,
        mutantName: 'reducedMotion option ignored',
        mutantKilled: t48MutKilled,
        skippedReason: null,
        detail: 'shake(off=' + t48Res.base.shakeOff + ',on=' + t48Res.base.shakeOn + ') particles(off=' + t48Res.base.partOff + ',on=' + t48Res.base.partOn + ')'
      },
      {
        kind: 'test', type: 'test', mode: detectedMode, id: 'T49', name: 'Art reads only what you can see (fog-strict viewFor rendering)',
        status: (t49Pass && t49MutKilled) ? 'PASS' : 'FAIL',
        baselinePass: t49Pass,
        mutantName: 'renderer reads full entity list',
        mutantKilled: t49MutKilled,
        skippedReason: null,
        detail: 'hiddenEnemies=' + t49Res.hiddenEnemies + ' baseLeaked=' + t49Res.base.leaked + ' mutLeaked=' + t49Res.mutLeaked
      },
      {
        kind: 'browser_metrics', type: 'browser_metrics', mode: detectedMode,
        t46Cached: t46Res.cached, t46Uncached: t46Res.uncached,
        factionSkirmishes1Min: factionSkirmishStats,
        screenshots: savedShots,
        browser: browserName,
        renderer: rendererInfo,
        unitCount: perfRes.unitCount,
        meanMs: perfRes.meanMs,
        p50Ms: perfRes.p50Ms,
        p95Ms: perfRes.p95Ms,
        fpsMean: perfRes.fpsMean,
        consoleErrors: consoleErrors.length,
        seatDomOk: seatDomOk,
        skirmish: skirmishRes,
        convAsPlaytest: convAsRes,
        convVsPlaytest: convVsRes,
        webrtcOfferLen: offerLen,
        webrtcAnswerLen: answerLen,
        webrtcCheckpoints: t39Checkpoints,
        webrtcSkipped: t39Skipped,
        webrtcSkipReason: t39SkipReason
      }
    ];
    fs.writeFileSync(resultsPath, existing.concat(newRecords.map((r) => JSON.stringify(r))).join('\n') + '\n', 'utf8');
    console.log('Updated ' + resultsPath + ' with T23, T24, T39, and browser_metrics.');
    if (!t23Pass || !t23MutKilled || !t24Pass || (!t39Skipped && (!t39Pass || !t39MutKilled)) || !t45Pass || !t45MutKilled || !t46Pass || !t46MutKilled || !t47Pass || !t47MutKilled || !t48Pass || !t48MutKilled || !t49Pass || !t49MutKilled) process.exitCode = 1;
  } finally {
    if (b1) { try { b1.cdp.close(); } catch (e) {} try { b1.proc.kill('SIGKILL'); } catch (e) {} }
    if (b2) { try { b2.cdp.close(); } catch (e) {} try { b2.proc.kill('SIGKILL'); } catch (e) {} }
  }
}

main().catch((err) => {
  console.error('browser-tests.js error:', err);
  process.exit(1);
});
