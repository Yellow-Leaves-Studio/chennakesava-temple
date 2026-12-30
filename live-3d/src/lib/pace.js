// Sharpness: start modestly, go one step up only while the screen's own pace is kept, and never retry a step that failed
export function pacer(phone, change) {
  const most = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2), STEPS = [1, 1.25, 1.5, 1.75, 2].filter((q) => q < most).concat(most); let step = STEPS.findIndex((q) => q >= Math.min(most, phone ? 1 : 1.5)), roof = STEPS.length - 1, times = [], pace = 1e9, skip = 20, fell = 0;
  return {
    get ratio() { return STEPS[step]; },
    tick(dt) {
      if (skip-- > 0) return; times.push(dt); if (times.length < 45) return; const p = times.sort((a, b) => a - b)[33]; times = [];
      if (fell) { const no = p > fell * .92; fell = 0; if (no) { pace = p; roof = STEPS.length - 1; step++; skip = 30; change(); return; } }      // fewer dots did not help: the screen itself is slower now, so accept its pace
      pace = Math.min(pace, p);
      if (p > Math.max(pace * 1.15, 9) && step) { fell = p; roof = --step; skip = 30; change(); } else if (step < roof) { step++; skip = 30; change(); }
    },
  };
}
