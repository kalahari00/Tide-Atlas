import {markPulses} from './pulses.js'
// Ages increase into the past in the source data and decrease left to right on screen.
export let series = []
export function startSeries(data) {
  if (!Array.isArray(data) || data.length < 2 ||
      data.some(([t, h], i) => !Number.isFinite(t) || !Number.isFinite(h) ||
        (i > 0 && t <= data[i-1][0]))) throw Error('Invalid sea-level record')
  series = data
}

export function sea(t) {
  let lo = 0, hi = series.length - 1
  if (t <= series[lo][0]) return series[lo][1]
  if (t >= series[hi][0]) return series[hi][1]
  while (hi - lo > 1) {
    const i = (lo + hi) >> 1
    if (series[i][0] > t) hi = i
    else lo = i
  }
  const [x, y] = series[lo], [a, b] = series[hi]
  return y + (b - y) * ((t - x) / (a - x))
}

// A plateau is a single date interval. At a peak or trough the two
// neighbouring line segments must produce only one date.
export function matches(h) {
  const found = []
  if (!Number.isFinite(h)) return found
  for (let i = 1; i < series.length; ++i) {
    const [x, y] = series[i-1], [a, b] = series[i]
    if (h < Math.min(y, b) - 1e-9 || h > Math.max(y, b) + 1e-9) continue
    const u = y === b ? x : Math.min(a, Math.max(x, x + (a-x) * ((h-y)/(b-y))))
    const v = y === b ? a : u
    const prev = found.at(-1)
    if (prev && Math.abs(u - prev[1]) < 1e-5) prev[1] = v
    else found.push([u, v])
  }
  return found
}

const formats = new Map()
export function fmt(x, k=0) {
  if (!formats.has(k)) formats.set(k, new Intl.NumberFormat('en-US', {maximumFractionDigits:k}))
  const s = formats.get(k).format(x)
  return s === '-0' ? '0' : s.replace('-', '−')
}
export function val(x, k=0) {
  const s = fmt(x, k)
  return x > 0 && s !== '0' ? '+' + s : s
}
export const short = t => t === 0 ? 'Present' : t < 1000 ? fmt(t) : fmt(t/1000, 2) + 'k'

function tickStep(range, count) {
  const ideal = range / Math.max(count, 1)
  const unit = 10 ** Math.floor(Math.log10(ideal))
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10].find(n => n*unit >= ideal) * unit
}

export function plot(c, stage, age, level, custom, event, mode='world', pulse=null) {
  const w = c.clientWidth, h = c.clientHeight
  if (!w || !h) return
  const dpr = Math.max(2, devicePixelRatio)
  if (c.width !== Math.round(w*dpr) || c.height !== Math.round(h*dpr)) {
    c.width = Math.round(w*dpr)
    c.height = Math.round(h*dpr)
  }
  const ctx = c.getContext('2d'), style = getComputedStyle(c.parentElement)
  const left = parseFloat(style.getPropertyValue('--left')) || 58
  const right = w - (parseFloat(style.getPropertyValue('--right')) || 26)
  c.coords = {left, right}
  const [past, recent] = stage, range = past - recent, small = w < 640
  if (range <= 0 || right <= left || h < 34) return
  const x = t => left + (past - t) / range * (right-left)
  const bottom = h - (h < 75 ? 20 : 25), top = 8
  const points = [[past, sea(past)]]
  for (let i = series.length - 1; i >= 0; --i) {
    const p = series[i]
    if (p[0] < past && p[0] > recent) points.push(p)
  }
  points.push([recent, sea(recent)])
  const follow = mode === 'world'
  let hi = custom && !follow ? 34 : 10, lo = custom && !follow ? -178 : -145
  let ticks = h <= 75 ? [0, -120] : [0, -60, -120]
  // Keep the horizontal axis linear. Use a tighter, fixed vertical scale
  // during replays so a few metres at the sill are visible.
  if ((pulse || event) && (!custom || follow) && range <= 10000) {
    const levels = points.map(p => p[1])
    if(event)levels.push(event.h)
    const min = Math.min(...levels), max = Math.max(...levels)
    const step = Math.max(pulse?1:5, tickStep(max-min || 1, 2))
    const mid = Math.round((max+min)/(2*step)) * step
    hi = Math.max(max+2, mid+1.24*step)
    lo = Math.min(min-2, mid-1.24*step)
    ticks = h <= 75 ? [mid+step, mid-step] : [mid+step, mid, mid-step]
  }
  // Retain the dated curve's scale across zero. Expand smoothly only if
  // the manually selected level would run off the edge of the chart.
  if (follow && custom) {
    hi = Math.max(hi, level + 2)
    lo = Math.min(lo, level - 2)
  }
  const y = v => top + (hi-v)/(hi-lo) * (bottom-top)
  c.coords={left,right,past,recent,y,lo,hi}
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  function line(ax, ay, bx, by, color, sw=1) {
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.lineWidth = sw
    ctx.strokeStyle = color
    ctx.stroke()
  }

  ctx.font = '500 ' + (small || h < 75 ? '12' : '13') + 'px DM, sans-serif'
  ctx.fillStyle = '#afc5d0'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (const v of ticks) {
    const py = y(v)
    line(left, py, right, py, '#adcbd329')
    const label = fmt(v, 1) + ' m'
    ctx.fillText(label, left - (small ? 5 : 9), py, left - (small ? 5 : 9))
  }

  const interval = tickStep(range, (right-left)/(small ? 52 : 75))
  const dates = [past]
  for (let t = Math.floor(past/interval)*interval; t > recent; t -= interval) {
    if (x(t) - x(dates.at(-1)) >= (small ? 48 : 55) && right - x(t) >= 54) dates.push(t)
  }
  dates.push(recent)
  ctx.textAlign = 'center'
  for (const t of dates) {
    const px = x(t), label = short(t)
    line(px, top, px, bottom, '#b5d5de21')
    ctx.fillText(label, Math.min(px, w-ctx.measureText(label).width/2-1), h-9)
  }

  markPulses(ctx,x,past,recent,top,bottom,mode,pulse)
  const path = new Path2D()
  path.moveTo(left, y(points[0][1]))
  for (let i = 1; i < points.length; i++) path.lineTo(x(points[i][0]), y(points[i][1]))
  const area = new Path2D(path)
  area.lineTo(right, bottom)
  area.lineTo(left, bottom)
  area.closePath()
  const fill = ctx.createLinearGradient(0, top, 0, bottom)
  fill.addColorStop(0, '#4ed6d568')
  fill.addColorStop(1, '#45bfc012')
  ctx.fillStyle = fill
  ctx.fill(area)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.9
  ctx.strokeStyle = '#68d8d4'
  ctx.stroke(path)
  if (event || custom) {
    ctx.setLineDash([5,4])
    const shelf = y(custom ? level : event.h)
    line(left, shelf, right, shelf, '#faca77ce', 1.2)
    ctx.setLineDash([])
  }
  // A hypothetical level has no historical date to mark.
  if (!custom && age >= recent && age <= past) {
    const px = x(age), py = y(level)
    line(px, 1, px, bottom + 2, '#ffd07d', 1.9)
    ctx.fillStyle = '#ffce7933'
    ctx.beginPath()
    ctx.arc(px, py, 10, 0, Math.PI*2)
    ctx.fill()
    ctx.fillStyle = '#ffce78'
    ctx.beginPath()
    ctx.arc(px, py, 5.8, 0, Math.PI*2)
    ctx.fill()
    ctx.strokeStyle = '#fff4d7'
    ctx.lineWidth = 1.8
    ctx.stroke()
  }
}
