import { clampChroma, formatHex, formatHex8 } from 'culori'
import data from './snapshot.json' with { type: 'json' }

export const defaultPreset = 'b27GcrRo'
export const palettePath = 'src/lib/ui/theme/colors.ts'
const alphabet =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const widths = [3, 3, 4, 6, 6, 6, 6, 6, 6, 5]
type Palette = Record<string, string>
const palettes: Record<string, { light: Palette; dark: Palette }> = data.vars
const legacyCharts: Record<string, string> = data.v1

// shadcn-ui/ui preset/preset.ts: little-endian fields, Base62 wire format.
function decode(code: string) {
  const invalid = new Error(`Invalid or unsupported shadcn preset: ${code}`)
  if (!/^[ab][0-9A-Za-z]{1,9}$/.test(code)) throw invalid
  let value = 0
  for (const ch of code.slice(1)) value = value * 62 + alphabet.indexOf(ch)
  const fields = widths.slice(0, code[0] === 'a' ? 8 : 10).map((width, i) => {
    const field = value % 2 ** width
    value = Math.floor(value / 2 ** width)
    if (field >= (data.fields[i] ?? 0)) throw invalid
    return field
  })
  const base = data.base[fields[6] ?? -1]
  const theme = data.themes[fields[5] ?? -1]
  if (value || !base || !theme || !palettes[base] || !palettes[theme])
    throw invalid
  const chart =
    fields[8] === undefined
      ? (legacyCharts[theme] ?? theme)
      : data.themes[fields[8]]
  if (!chart || !palettes[chart]) throw invalid
  if ([theme, chart].some((name) => name !== base && data.base.includes(name)))
    throw invalid
  return {
    base: palettes[base],
    theme: palettes[theme],
    chart: palettes[chart],
    bold: fields[1] === 1,
  }
}

export function paletteSource(code: string) {
  const { base, theme, chart, bold } = decode(code)
  function mode(key: 'light' | 'dark') {
    const tokens = { ...base[key], ...theme[key] }
    const lines = Object.keys(tokens)
      .filter((k) => k !== 'radius')
      .map((name) => {
        const source =
          bold && name.startsWith('accent')
            ? name.replace('accent', 'primary')
            : name
        const css = name.startsWith('chart-')
          ? chart[key][name]
          : tokens[source]
        const color = css && clampChroma(css, 'oklch')
        if (!color) throw new Error(`Invalid ${key} color: ${name}`)
        const hex = (
          color.alpha === undefined || color.alpha === 1
            ? formatHex(color)
            : formatHex8(color)
        ).toUpperCase()
        return `    ${name.replace(/-(.)/g, (_, ch: string) => ch.toUpperCase())}: '${hex}',`
      })
    return `  ${key}: {\n${lines.join('\n')}\n  },`
  }
  return `// shadcn preset ${code} — sRGB colors for OpenTUI.\nexport const colors = {\n${mode('light')}\n${mode('dark')}\n} as const\n`
}
