/* Short interface sounds, made in the browser. No sound files.
   Nothing here runs until the visitor turns sounds on. */
export function createSound() {
  const audio = new AudioContext(), out = audio.createGain();
  out.gain.value = .16; out.connect(audio.destination);
  const note = (from, to, long, loud, type = "sine", wait = 0) => {
    const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    o.connect(g).connect(out); o.start(t); o.stop(t + long + .02);
  };
  const sounds = {
    hover: () => note(1500, 1250, .045, .10),
    press: () => { note(620, 940, .09, .30, "triangle"); note(1880, 1880, .06, .08, "sine", .03); },
    key: () => note(1900 + Math.random() * 500, 1100, .025, .10, "triangle"),
    open: () => { note(330, 660, .16, .25, "triangle"); note(990, 1320, .20, .12, "sine", .07); },
    close: () => note(660, 300, .14, .22, "triangle")
  };
  return {
    play(name) { if (audio.state === "running") sounds[name]?.(); },
    on(yes) { return yes ? audio.resume() : audio.suspend(); }
  };
}
