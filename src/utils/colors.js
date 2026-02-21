/**
 * Interpolate between two hex colors by t (0→1).
 * Returns an rgb(...) string.
 */
export function lerpHex(a, b, t) {
  const parse = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  const [ar, ag, ab] = parse(a)
  const [br, bg, bb] = parse(b)
  const r  = Math.round(ar + (br - ar) * t)
  const g  = Math.round(ag + (bg - ag) * t)
  const bl = Math.round(ab + (bb - ab) * t)
  return `rgb(${r},${g},${bl})`
}

/**
 * Map tachyonFrequency (0–10) → core glow color.
 * 0–3.3: cyan → green
 * 3.3–6.6: green → amber
 * 6.6–10: amber → plasma/orange
 */
export function tachyonToColor(freq) {
  if (freq <= 3.3) return lerpHex('#00f5ff', '#10b981', freq / 3.3)
  if (freq <= 6.6) return lerpHex('#10b981', '#f59e0b', (freq - 3.3) / 3.3)
  return lerpHex('#f59e0b', '#ff6b35', (freq - 6.6) / 3.4)
}

/**
 * Convert any CSS color string to rgba with alpha.
 * Works for both rgb(...) strings (from lerpHex) and #rrggbb hex strings.
 */
export function hexAlpha(color, alpha) {
  if (color.startsWith('rgb')) {
    return color.replace('rgb', 'rgba').replace(')', `,${alpha})`)
  }
  const r = parseInt(color.slice(1, 3), 16)
  const g = parseInt(color.slice(3, 5), 16)
  const b = parseInt(color.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/**
 * Parse any CSS color string (hex or rgb/rgba) into [r,g,b] 0-255.
 */
export function colorToRgb(color) {
  if (color.startsWith('#')) {
    return [
      parseInt(color.slice(1, 3), 16),
      parseInt(color.slice(3, 5), 16),
      parseInt(color.slice(5, 7), 16),
    ]
  }
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])]
  return [0, 245, 255]
}

/**
 * Parse a CSS color string into normalized [r,g,b] 0-1 for Three.js.
 */
export function colorToThree(color) {
  const [r, g, b] = colorToRgb(color)
  return [r / 255, g / 255, b / 255]
}
