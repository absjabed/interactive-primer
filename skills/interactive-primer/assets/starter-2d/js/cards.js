// Right-rail cards. Each factory returns { el, update(stepIndex, direction) }.
// A lesson picks its cards in order; StepCard is always first.

const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

/** Step text + Back / "Next: <label>" navigation. */
export function StepCard(lesson, ctx) {
  const pages = lesson.steps.map((s) => `
    <div class="step-card__page" aria-hidden="true">
      <h2>${s.title || s.label}</h2>
      ${s.body.map((p) => `<p>${p}</p>`).join('')}
      ${s.note ? `<div class="note"><div><b>${s.note.title}</b>${s.note.text}</div></div>` : ''}
    </div>`).join('');
  const el = h(`
    <section class="card step-card" aria-label="Step">
      <div class="step-card__top"><span class="eyebrow" data-count></span><span class="chip" data-kind></span></div>
      <div class="step-card__pages" aria-live="polite">${pages}</div>
      <div class="step-card__nav">
        <button class="btn" data-back>← Back</button>
        <button class="btn btn--primary" data-next><span data-next-label></span><span>→</span></button>
      </div>
    </section>`);
  el.querySelector('[data-back]').onclick = ctx.back;
  el.querySelector('[data-next]').onclick = ctx.next;
  const pageEls = [...el.querySelectorAll('.step-card__page')];
  return {
    el,
    update(i, dir = 1) {
      const s = lesson.steps[i];
      el.style.setProperty('--slide', `${dir * 24}px`);
      pageEls.forEach((p, k) => { p.classList.toggle('is-current', k === i); p.setAttribute('aria-hidden', k !== i); });
      el.querySelector('[data-count]').textContent = `Step ${i + 1} / ${lesson.steps.length}`;
      el.querySelector('[data-kind]').textContent = s.kind;
      el.querySelector('[data-back]').disabled = i === 0;
      const next = lesson.steps[i + 1];
      // The button says what the next click buys.
      el.querySelector('[data-next-label]').textContent = next ? `Next: ${next.label}` : ctx.nextLessonLabel();
    },
  };
}

const KEYWORDS = /\b(if|else|while|for each|for|repeat|until|return|function)\b/g;

/** Pseudocode with per-step line focus. `src` is a plain indented string. */
export function CodeCard(title = 'Pseudocode') {
  return (lesson) => {
    const lines = lesson.code.replace(/^\n|\s+$/g, '').split('\n').map((raw, i) => {
      const indent = raw.match(/^ */)[0].length;
      const text = raw.trim().replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
        .replace(/(\/\/.*)$/, '<span class="tok-com">$1</span>')
        .replace(KEYWORDS, '<span class="tok-kw">$1</span>');
      return `<span class="code__line" data-n="${i + 1}" style="--indent:${indent}">${text || ' '}</span>`;
    }).join('');
    const el = h(`<section class="card code-card" aria-label="${title}"><h3>${title}</h3><pre class="code">${lines}</pre></section>`);
    const pre = el.querySelector('.code');
    return {
      el,
      update(i) {
        // `lines` missing: no focus, all lines lit. `lines: []`: the code does not
        // apply to this step, so every line is dimmed.
        const focus = lesson.steps[i].lines || [];
        pre.classList.toggle('has-focus', Array.isArray(lesson.steps[i].lines));
        [...pre.children].forEach((l, k) => l.classList.toggle('is-focus', focus.includes(k + 1)));
        const first = pre.querySelector('.is-focus');
        if (first) pre.scrollTop = Math.max(0, first.offsetTop - pre.clientHeight / 3); // scroll the block, never the page
      },
    };
  };
}

/** A small table that turns the picture into numbers. */
export function FactsCard(title = 'By the numbers') {
  return (lesson) => {
    const el = h(`<section class="card facts" aria-label="${title}"><h3>${title}</h3><dl></dl><p></p></section>`);
    let last = {};
    return {
      el,
      update(i) {
        const facts = lesson.steps[i].facts;
        el.hidden = !facts;
        if (!facts) return;
        el.querySelector('dl').innerHTML = facts.rows.map((r) => `
          <div class="facts__row ${r.active ? 'is-active' : ''}">
            <dt>${r.label} ${r.detail ? `<small>${r.detail}</small>` : ''}</dt>
            <dd class="${last[r.label] !== undefined && last[r.label] !== r.value ? 'is-changed' : ''} ${typeof r.value === 'string' && /[A-Za-z]{3,}/.test(r.value) ? 'is-text' : ''}">${r.value}</dd>
          </div>`).join('');
        last = Object.fromEntries(facts.rows.map((r) => [r.label, r.value]));
        el.querySelector('p').textContent = facts.note || '';
      },
    };
  };
}
