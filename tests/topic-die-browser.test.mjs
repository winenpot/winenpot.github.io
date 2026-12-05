// TOPIC_CDP=http://127.0.0.1:9229 TOPIC_BASE_URL=http://127.0.0.1:4322 node --test tests/topic-die-browser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const cdp = process.env.TOPIC_CDP ?? 'http://127.0.0.1:9229';
const base = process.env.TOPIC_BASE_URL ?? 'http://127.0.0.1:4322';
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function session() {
  const target = await fetch(`${cdp}/json/new?about:blank`, { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const current = ++id;
    const timer = setTimeout(() => { pending.delete(current); reject(new Error(`CDP timeout: ${method}`)); }, 10000);
    pending.set(current, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
    ws.send(JSON.stringify({ id: current, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  return { send, evaluate, close: () => ws.close() };
}

test('About measures topic layouts only once before the die is ready', async () => {
  const { send, evaluate, close } = await session();
  try {
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__topicRects = 0;
      const originalRect = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function (...args) {
        if (this.matches?.('[data-topic-field]')) window.__topicRects++;
        return originalRect.apply(this, args);
      };
    ` });
    await send('Page.navigate', { url: new URL('/about/', base).href });
    for (let i = 0; i < 100 && !await evaluate("!!document.querySelector('[data-topic-field][data-variant]')"); i++) await wait(100);
    const calls = await evaluate(`(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      return window.__topicRects;
    })()`);
    assert.ok(calls <= 26, `initialization remeasured all 24 arrangements: ${calls} field layouts`);
  } finally { close(); }
});

for (const width of [375, 768, 1440]) {
  test(`${width}px: all topic arrangements fit without resizing the card`, async () => {
    const { send, evaluate, close } = await session();
    try {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width === 375 });
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await send('Page.navigate', { url: new URL('/about/', base).href });
      for (let i = 0; i < 100 && !await evaluate("!!document.querySelector('[data-topic-field][data-variant]')"); i++) await wait(100);
      assert.equal(await evaluate("!!document.querySelector('[data-topic-field][data-variant]')"), true);
      const result = await evaluate(`(async () => {
        await document.fonts.ready;
        const card = document.querySelector('[data-topic-card]');
        const die = card.querySelector('[data-topic-die]');
        const field = card.querySelector('[data-topic-field]');
        const before = card.getBoundingClientRect().height;
        let smallest = before, tallest = before, clipped = false;
        const faces = new Set();
        for (let i = 0; i < 120; i++) {
          die.click();
          const box = card.getBoundingClientRect();
          smallest = Math.min(smallest, box.height);
          tallest = Math.max(tallest, box.height);
          faces.add(Number(field.dataset.variant));
          const list = [...field.querySelectorAll('a')];
          const r = field.getBoundingClientRect();
          clipped ||= list.length !== 8 || list.some(a => a.getBoundingClientRect().bottom > r.bottom + 1);
        }
        return { smallest, tallest, before, clipped, faces: faces.size };
      })()`);
      assert.equal(result.clipped, false, 'all links fit within the topic field');
      assert.ok(result.faces > 10, 'the die selects varied arrangements');
      assert.ok(result.tallest - result.smallest < 1, `card jumped from ${result.smallest} to ${result.tallest}px`);
    } finally { close(); }
  });
}

test('d24 button has lit polyhedral facets, no caption, and a transform-only toss', async () => {
  const { send, evaluate, close } = await session();
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: new URL('/about/', base).href });
    for (let i = 0; i < 100 && !await evaluate("!!document.querySelector('[data-topic-field][data-variant]')"); i++) await wait(100);
    const result = await evaluate(`(() => {
      const die = document.querySelector('[data-topic-die]');
      const facets = [...die.querySelectorAll('[data-die-facet]')];
      die.click();
      const body = die.querySelector('[data-die-body]');
      return {
        facets: facets.length,
        shades: new Set(facets.map(p => p.dataset.shade)).size,
        caption: die.textContent.includes('roll d24'),
        bodyAnimation: body?.getAnimations().length ?? 0,
        buttonAnimation: die.getAnimations().length,
        accessible: die.getAttribute('aria-label'),
        height: die.getBoundingClientRect().height,
        face: Number(die.querySelector('[data-die-face]').textContent),
      };
    })()`);
    assert.ok(result.facets >= 7, 'visible geometric faces');
    assert.ok(result.shades >= 3, 'light varies across visible facets');
    assert.equal(result.caption, false, 'no label printed below the die');
    assert.ok(result.bodyAnimation > 0, 'only the 3D die tosses');
    assert.equal(result.buttonAnimation, 0);
    assert.ok(result.height >= 44 && result.accessible?.includes('24-sided'));
    assert.ok(result.face >= 1 && result.face <= 24);
  } finally { close(); }
});
