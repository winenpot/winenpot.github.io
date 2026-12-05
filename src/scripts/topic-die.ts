/** A d24 chooses among 24 fresh, shuffled layouts of the same linked topics. */
const SIDES = 24;

function randomBelow(bound: number) {
  const value = new Uint32Array(1);
  const ceiling = Math.floor(0x100000000 / bound) * bound;
  do { crypto.getRandomValues(value); } while (value[0] >= ceiling);
  return value[0] % bound;
}

interface Placement {
  item: HTMLLIElement;
  shift: number;
  rise: number;
  tilt: number;
  size: number;
  kind: 'word' | 'tag';
  tone: number;
}

export function mountTopicDie(card: HTMLElement) {
  const field = card.querySelector<HTMLElement>('[data-topic-field]');
  const die = card.querySelector<HTMLButtonElement>('[data-topic-die]');
  const dieBody = die?.querySelector<HTMLElement>('[data-die-body]');
  const faceText = die?.querySelector<SVGTextElement>('[data-die-face]');
  const status = card.querySelector<HTMLElement>('[data-die-status]');
  if (!field || !die || !dieBody || !faceText || !status || !globalThis.crypto?.getRandomValues) return;

  const list = field;
  const number = faceText;
  const announcement = status;
  const items = [...list.querySelectorAll<HTMLLIElement>('li')];
  if (!items.length) return;
  const seen = new Set<string>();
  const variants = Array.from({ length: SIDES }, () => {
    let order: number[] = [];
    for (let attempt = 0; attempt < 100; attempt++) {
      order = items.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = randomBelow(i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      if (items.length < 4 || !seen.has(order.join(','))) break;
    }
    seen.add(order.join(','));
    return order.map((index): Placement => {
      const kind = randomBelow(2) ? 'word' : 'tag';
      return {
        item: items[index], kind,
        shift: randomBelow(7) * 6,
        rise: randomBelow(33) - 16,
        tilt: randomBelow(5) - 2,
        size: kind === 'word' ? 22 + randomBelow(11) : 16 + randomBelow(5),
        tone: randomBelow(3),
      };
    });
  });

  function show(face: number, announce: boolean) {
    const group = document.createDocumentFragment();
    for (const { item, shift, rise, tilt, size, kind, tone } of variants[face - 1]) {
      item.style.setProperty('--shift', `${shift}px`);
      item.style.setProperty('--rise', `${rise}px`);
      item.style.setProperty('--tilt', `${tilt}deg`);
      item.style.setProperty('--size', `${size}px`);
      item.dataset.kind = kind;
      item.dataset.tone = String(tone);
      group.appendChild(item);
    }
    list.appendChild(group);
    list.dataset.variant = String(face);
    number.textContent = String(face);
    if (announce) announcement.textContent = `Rolled ${face} of ${SIDES}. The topics moved.`;
  }

  function lockFieldHeight() {
    const selected = Number(list.dataset.variant);
    list.style.height = '';
    let height = 0;
    for (let face = 1; face <= SIDES; face++) {
      show(face, false);
      const bounds = list.getBoundingClientRect();
      const lowest = Math.max(...items.map((item) => item.getBoundingClientRect().bottom - bounds.top));
      height = Math.max(height, bounds.height, lowest + 12);
    }
    list.style.height = `${Math.ceil(height)}px`;
    show(selected, false);
  }

  show(randomBelow(SIDES) + 1, false);
  function initialize() {
    lockFieldHeight();
    die!.hidden = false;
    let observedWidth = list.getBoundingClientRect().width;
    new ResizeObserver(([entry]) => {
      if (Math.abs(entry.contentRect.width - observedWidth) < 0.5) return;
      observedWidth = entry.contentRect.width;
      lockFieldHeight();
    }).observe(list);
  }
  if (document.fonts.status === 'loaded') initialize();
  else document.fonts.ready.then(initialize);
  die.addEventListener('click', () => {
    show(randomBelow(SIDES) + 1, true);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dieBody.getAnimations().forEach(animation => animation.cancel());
      dieBody.animate([
        { transform: 'perspective(160px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) translateY(0)' },
        { transform: 'perspective(160px) rotateX(135deg) rotateY(220deg) rotateZ(32deg) translateY(-9px)' },
        { transform: 'perspective(160px) rotateX(360deg) rotateY(720deg) rotateZ(360deg) translateY(0)' },
      ], { duration: 540, easing: getComputedStyle(card).getPropertyValue('--ease-out').trim() });
    }
  });
}
