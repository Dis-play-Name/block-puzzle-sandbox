function workshopImpacts(samples) {
  const buffers = new WeakMap();
  const last = { wood: -1, bin: -1, plate: -1 };
  const voices = new Set();
  function clip(kind) {
    if (!buffers.has(ctx)) buffers.set(ctx, new Map());
    const cache = buffers.get(ctx);
    const bank = samples[kind];
    let index = Math.floor(Math.random() * (bank.length - (last[kind] < 0 ? 0 : 1)));
    if (last[kind] >= 0 && index >= last[kind]) index++;
    last[kind] = index;
    const key = kind + index;
    if (!cache.has(key)) {
      const pcm = atob(bank[index]);
      const buffer = ctx.createBuffer(1, pcm.length / 2, 24000);
      const channel = buffer.getChannelData(0);
      const bytes = Uint8Array.from(pcm, (c) => c.charCodeAt(0));
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < channel.length; i++) channel[i] = view.getInt16(i * 2, true) / 32768;
      cache.set(key, buffer);
    }
    return cache.get(key);
  }
  function stop() {
    for (const source of voices) source.stop();
    voices.clear();
  }
  const natural = () => !G.rescue && window.lab?.cfg.natural;
  function motor(open) {
    if (!natural()) return false;
    if (!ready()) return true;
    const t = now(),
      opt = { pan: 0.18, wet: 0.02 };
    noise(t, 0.012, 0.042, 0.071, 'bandpass', 1800, 860, 1.5, opt);
    noise(
      t + 0.008,
      0.047,
      open ? 0.29 : 0.23,
      0.058,
      'bandpass',
      open ? 540 : 950,
      open ? 1120 : 440,
      2.7,
      opt,
    );
    tone('triangle', open ? 164 : 224, open ? 216 : 151, t, 0.028, open ? 0.28 : 0.21, 0.012, opt);
    return true;
  }
  function play(kind, piece) {
    const plate = kind === 'plate';
    if ((!piece && !plate) || !natural()) return false;
    if (!ready() || voices.size >= 4) return true;
    const mass = plate ? 1 : Math.min(1, Math.log2(Math.max(1, piece.cells.length)) / 3.5);
    const pan = panOf(piece) * 0.42;
    if (kind === 'air') {
      noise(now(), 0.026, 0.145, 0.085 + 0.027 * mass, 'bandpass', 850, 430, 1.1, { pan, wet: 0.018 });
      return true;
    }
    const wood = kind === 'wood';
    const source = ctx.createBufferSource();
    source.buffer = clip(kind);
    source.playbackRate.value =
      (wood ? 0.94 : plate ? 1.11 : 1.08) - 0.17 * mass + (Math.random() - 0.5) * 0.06;
    const gain = ctx.createGain();
    gain.gain.value = (wood ? 1.18 : plate ? 1.03 : 0.82) * (0.84 + 0.16 * mass);
    source.connect(gain);
    out(gain, pan, wood ? 0.026 : 0.06);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    return true;
  }
  return { play, stop, natural, motor };
}
