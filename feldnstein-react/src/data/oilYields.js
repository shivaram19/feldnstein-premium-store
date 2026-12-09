// ADR-0044/0046: industry-reference ranges (kg of raw seed per 1 litre of
// oil), supplied by the owner. Stored as [min, max] so every displayed string,
// bar length, and delta chip derives from one numeric source.
export const OILS = [
  { name: 'Groundnut', refined: [2.1, 2.3], coldPressed: [2.5, 2.9], gaanuga: [3.0, 3.5] },
  { name: 'Mustard', refined: [2.4, 2.7], coldPressed: [2.8, 3.3], gaanuga: [3.3, 3.8] },
  { name: 'Sunflower', refined: [2.1, 2.4], coldPressed: [2.5, 3.0], gaanuga: [3.0, 3.5] },
  { name: 'White Sesame', refined: [2.0, 2.3], coldPressed: [2.4, 2.8], gaanuga: [2.8, 3.3] },
  { name: 'Black Sesame', refined: [2.0, 2.3], coldPressed: [2.4, 2.8], gaanuga: [2.8, 3.3] },
  { name: 'Coconut (Copra)', refined: [1.4, 1.6], coldPressed: [1.7, 2.0], gaanuga: [2.0, 2.3] },
  { name: 'Black Cumin (Nigella)', refined: [2.5, 3.0], coldPressed: [3.0, 3.5], gaanuga: [3.5, 4.0] },
]

export const fmt = ([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}`
export const mid = ([a, b]) => (a + b) / 2

export const deltaVsRefined = oil => {
  const pct = Math.round(((mid(oil.gaanuga) / mid(oil.refined)) - 1) * 100)
  return `≈ +${pct}% seed vs refined`
}
