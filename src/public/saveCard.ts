// "Save my card": draws the prediction card as a picture with plain canvas
// code (no library), then opens the phone's share sheet so it can go straight
// to WhatsApp or Photos. Where sharing files is not possible, it downloads.
import { cardQuote, cardTitle, predictionLines, type CardLine } from '../lib/predictionCard'
import { callName } from '../lib/babyHost'
import type { FormValues } from '../lib/submit'
import type { ParentLabels } from '../settings'

// subtitle: the fun title from their guesses, like "Team Girl · Night Owl".
// quote: a line from the baby about them, like "Ajji thinks I'm a night owl."
export type CardContent = { title: string; subtitle: string | null; quote: string | null; lines: CardLine[]; footer: string }

// What goes on the picture: their names first, then their guesses.
export function cardContent(form: FormValues, parents: ParentLabels, familyName: string, dueDate: string): CardContent {
  // What the baby calls them, if they picked it; otherwise their first name.
  const who = callName(form.relation, form.senderName.trim().split(/\s+/)[0]).en
  const guesses = predictionLines(form, parents)
  // With no guesses, predictionLines already lists the names; don't repeat them.
  const onlyNames = guesses.length > 0 && guesses[0].label.endsWith('names')
  const names: CardLine[] = []
  if (!onlyNames) {
    const boys = form.boyNoIdea ? [] : form.boyNames.map((n) => n.trim()).filter(Boolean)
    const girls = form.girlNoIdea ? [] : form.girlNames.map((n) => n.trim()).filter(Boolean)
    if (boys.length) names.push({ label: 'Boy names', value: boys.join(', ') })
    if (girls.length) names.push({ label: 'Girl names', value: girls.join(', ') })
  }
  return {
    title: `${who}'s ${onlyNames ? 'ideas' : 'predictions'}`,
    subtitle: cardTitle(form, parents),
    quote: cardQuote(form, who, dueDate),
    lines: [...names, ...guesses],
    footer: `Baby ${familyName}, coming soon`,
  }
}

// The parts of `navigator` used here, so tests can stand in for a phone.
export type ShareNav = {
  canShare?: (data: { files: File[] }) => boolean
  share?: (data: { files: File[]; title?: string }) => Promise<void>
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled'

export async function saveCard(
  blob: Blob,
  fileName: string,
  nav: ShareNav = navigator,
  makeUrl: (b: Blob) => string = (b) => URL.createObjectURL(b),
): Promise<SaveResult> {
  const file = new File([blob], fileName, { type: 'image/png' })
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: fileName })
      return 'shared'
    } catch (error) {
      // Closing the share sheet is not an error.
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  const link = document.createElement('a')
  link.href = makeUrl(blob)
  link.download = fileName
  link.click()
  return 'downloaded'
}

// ---------------------------------------------------------------- drawing

const COLORS = { red: '#9e1b22', leaf: '#1d4f2e', ink: '#221b18', muted: '#5a4f49', paper: '#f3f6f1', line: '#cfc6be' }
const FONT = "'Baloo Tamma 2', system-ui, sans-serif"
const WIDTH = 1080
const PAD = 72

// Splits text into lines that fit `max` pixels wide.
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > max && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

// Loads a picture from the site to draw on the card. Null if it fails: a card
// without the picture is better than no card.
function picture(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

// Draws the card, like the one on screen: pale green with a green stitched
// border and a red temple-tooth edge, the laughing baby by the title and a
// footprint by the footer.
export async function drawCard(content: CardContent): Promise<Blob> {
  // Name the Kannada letters too, so a name typed in Kannada draws in our font.
  await document.fonts.load(`800 40px ${FONT}`, 'Aa ಹೆಸರಾಟ').catch(() => {})
  const [baby, footprints] = await Promise.all([picture('/baby-laughing.svg'), picture('/footprints.svg')])
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No canvas')

  // Work out each row's wrapped value first, so the height fits the content.
  ctx.font = `700 38px ${FONT}`
  const rows = content.lines.map((l) => ({ label: l.label, value: wrap(ctx, l.value, WIDTH - PAD * 2 - 360) }))
  const rowHeights = rows.map((r) => Math.max(1, r.value.length) * 50 + 34)
  // The fun title wraps onto more lines if a parent's name is long.
  ctx.font = `700 40px ${FONT}`
  // Leave room on the right of the title and fun title for the baby.
  const subtitle = content.subtitle ? wrap(ctx, content.subtitle, WIDTH - PAD * 2 - 170) : []
  ctx.font = `italic 500 38px ${FONT}`
  const quote = content.quote ? wrap(ctx, content.quote, WIDTH - PAD * 2) : []
  const top = 60 + 140 + subtitle.length * 54 + (quote.length ? 20 + quote.length * 50 : 0)
  const height = top + rowHeights.reduce((a, b) => a + b, 0) + 150
  canvas.width = WIDTH
  canvas.height = height

  ctx.fillStyle = COLORS.paper
  ctx.fillRect(0, 0, WIDTH, height)

  // Green running stitch just inside the edge.
  ctx.strokeStyle = COLORS.leaf
  ctx.lineWidth = 4
  ctx.setLineDash([16, 10])
  ctx.strokeRect(18, 48, WIDTH - 36, height - 66)
  ctx.setLineDash([])

  // Temple-tooth edge along the top.
  ctx.fillStyle = COLORS.red
  for (let x = 0; x < WIDTH; x += 36) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 18, 34)
    ctx.lineTo(x + 36, 0)
    ctx.fill()
  }

  if (baby) ctx.drawImage(baby, WIDTH - PAD - 140, 72, 140, 140)

  ctx.fillStyle = COLORS.leaf
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 64px ${FONT}`
  ctx.fillText(content.title, PAD, 60 + 90, WIDTH - PAD * 2 - 170)
  ctx.font = `700 40px ${FONT}`
  ctx.fillStyle = COLORS.red
  subtitle.forEach((part, i) => ctx.fillText(part, PAD, 60 + 150 + i * 54))
  ctx.font = `italic 500 38px ${FONT}`
  ctx.fillStyle = COLORS.ink
  const quoteTop = 60 + 150 + subtitle.length * 54 + 20
  quote.forEach((part, i) => ctx.fillText(part, PAD, quoteTop + i * 50))

  let y = top
  rows.forEach((row, i) => {
    ctx.font = `400 38px ${FONT}`
    ctx.fillStyle = COLORS.muted
    ctx.textAlign = 'left'
    ctx.fillText(row.label, PAD, y + 50)
    ctx.font = `700 38px ${FONT}`
    ctx.fillStyle = COLORS.ink
    ctx.textAlign = 'right'
    row.value.forEach((part, j) => ctx.fillText(part, WIDTH - PAD, y + 50 + j * 50))
    y += rowHeights[i]
    if (i < rows.length - 1) {
      ctx.strokeStyle = COLORS.line
      ctx.lineWidth = 3
      ctx.setLineDash([10, 8])
      ctx.beginPath()
      ctx.moveTo(PAD, y - 8)
      ctx.lineTo(WIDTH - PAD, y - 8)
      ctx.stroke()
      ctx.setLineDash([])
    }
  })

  ctx.textAlign = 'center'
  ctx.font = `600 34px ${FONT}`
  ctx.fillStyle = COLORS.muted
  const footer = `ಹೆಸರಾಟ · ${content.footer}`
  ctx.fillText(footer, WIDTH / 2, height - 60)
  if (footprints) ctx.drawImage(footprints, WIDTH / 2 - ctx.measureText(footer).width / 2 - 76, height - 98, 56, 42)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture'))), 'image/png'),
  )
}
