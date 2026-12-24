// [INPUT]: 浏览器 Web Speech API（window.speechSynthesis）与文章页 DOM 中的 [data-tts] 段落
// [OUTPUT]: 导出 initReader()，返回 { stop }；驱动「朗读 / 暂停 / 停止」按钮与当前段落高亮
// [POS]: src/lib/ 的朗读模块。只朗读当前可见（未被语言模式隐藏）的段落，长段落按句切块以避开浏览器长语音截断。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
type Item = { el: HTMLElement; text: string; lang: 'zh' | 'en' };

const LABELS = {
  idle: { zh: '朗读', en: 'Listen' },
  playing: { zh: '暂停', en: 'Pause' },
  paused: { zh: '继续', en: 'Resume' },
};

function splitSentences(text: string): string[] {
  const parts = text.match(/[^。！？；!?;.]+[。！？；!?;.]*\s*/g) || [text];
  return parts.map((p) => p.trim()).filter(Boolean);
}

function chunk(text: string, max = 150): string[] {
  const out: string[] = [];
  let buf = '';
  for (const s of splitSentences(text)) {
    if (buf && (buf + s).length > max) { out.push(buf); buf = ''; }
    if (s.length > max) {
      for (let i = 0; i < s.length; i += max) out.push(s.slice(i, i + max));
    } else {
      buf += s;
    }
  }
  if (buf) out.push(buf);
  return out;
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: 'zh' | 'en'): SpeechSynthesisVoice | undefined {
  const prefix = lang === 'zh' ? 'zh' : 'en';
  const list = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  return (
    list.find((v) => /xiaoxiao|xiaoyi|natural|google|samantha|jenny|aria/i.test(v.name)) ||
    list.find((v) => v.default) ||
    list[0]
  );
}

export function initReader() {
  const playBtn = document.getElementById('tts-play') as HTMLButtonElement | null;
  const stopBtn = document.getElementById('tts-stop') as HTMLButtonElement | null;
  const body = document.getElementById('note-body');
  if (!playBtn || !stopBtn || !body) return { stop: () => {} };

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!supported) {
    document.documentElement.classList.add('no-tts');
    return { stop: () => {} };
  }

  const playLabel = playBtn.querySelector('[data-label]');
  const state = { mode: 'idle' as 'idle' | 'playing' | 'paused', queue: [] as Item[], index: 0, current: null as HTMLElement | null, run: 0 };

  function paint() {
    playBtn!.dataset.state = state.mode;
    if (playLabel) playLabel.textContent = `${LABELS[state.mode].zh} ${LABELS[state.mode].en}`;
    playBtn!.setAttribute('aria-pressed', state.mode === 'playing' ? 'true' : 'false');
    stopBtn!.hidden = state.mode === 'idle';
  }

  function clearHighlight() {
    if (state.current) state.current.classList.remove('is-reading');
    state.current = null;
  }

  function collect(): Item[] {
    const els = Array.from(body!.querySelectorAll<HTMLElement>('[data-tts]'));
    const items: Item[] = [];
    for (const el of els) {
      if (!el.getClientRects().length) continue;
      const lang = (el.dataset.ttsLang === 'en' ? 'en' : 'zh') as 'zh' | 'en';
      const text = (el.dataset.ttsText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      for (const piece of chunk(text)) items.push({ el, text: piece, lang });
    }
    return items;
  }

  function speakNext(run: number) {
    if (run !== state.run) return;
    if (state.index >= state.queue.length) { finish(); return; }
    const item = state.queue[state.index++];
    const voices = window.speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(item.text);
    u.lang = item.lang === 'zh' ? 'zh-CN' : 'en-US';
    const v = pickVoice(voices, item.lang);
    if (v) u.voice = v;
    u.rate = item.lang === 'zh' ? 1 : 0.98;
    u.pitch = 1.05;

    const firstOfEl = state.current !== item.el;
    if (firstOfEl) {
      clearHighlight();
      state.current = item.el;
      item.el.classList.add('is-reading');
      const rect = item.el.getBoundingClientRect();
      if (rect.top < 120 || rect.bottom > window.innerHeight - 80) {
        item.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    u.onend = () => { if (run === state.run) speakNext(run); };
    u.onerror = (e) => {
      const err = (e as SpeechSynthesisErrorEvent).error;
      if (err === 'interrupted' || err === 'canceled') return;
      finish();
    };
    window.speechSynthesis.speak(u);
  }

  function finish() {
    state.run++;
    state.mode = 'idle';
    state.queue = [];
    state.index = 0;
    clearHighlight();
    paint();
  }

  function stop() {
    state.run++;
    try { window.speechSynthesis.cancel(); } catch { /* 浏览器未实现 cancel 时忽略 */ }
    state.mode = 'idle';
    state.queue = [];
    state.index = 0;
    clearHighlight();
    paint();
  }

  function start() {
    const items = collect();
    if (!items.length) return;
    state.run++;
    state.queue = items;
    state.index = 0;
    state.mode = 'playing';
    paint();
    window.speechSynthesis.cancel();
    speakNext(state.run);
  }

  playBtn.addEventListener('click', () => {
    if (state.mode === 'idle') start();
    else if (state.mode === 'playing') { window.speechSynthesis.pause(); state.mode = 'paused'; paint(); }
    else { window.speechSynthesis.resume(); state.mode = 'playing'; paint(); }
  });
  stopBtn.addEventListener('click', stop);
  window.addEventListener('pagehide', stop);
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => { /* 触发语音列表刷新，下一次播放自动选中 */ });
  }
  paint();
  return { stop };
}
