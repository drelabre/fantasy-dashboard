import { useEffect, useRef, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useDashboardStore } from '../../store/dashboardStore'

// ─── Telemetry data generator ──────────────────────────────────────────────────
// Each entry has a label, a base value, a unit, a range, and a drift amount
const TELEMETRY_DEFS = [
  { label: 'TACHYON FLUX',        base: 3.72,  unit: 'Tv',    range: 0.4,  decimals: 2 },
  { label: 'VOID PRESSURE',       base: 847,   unit: 'kPa',   range: 12,   decimals: 0 },
  { label: 'QUANTUM STABILITY',   base: 94.2,  unit: '%',     range: 3.5,  decimals: 1 },
  { label: 'NEURAL BANDWIDTH',    base: 1.4,   unit: 'Pb/s',  range: 0.2,  decimals: 2 },
  { label: 'PHASE ANGLE',         base: 23.7,  unit: '\u00b0', range: 2.1, decimals: 1 },
  { label: 'DARK MATTER DENSITY', base: 55,    unit: 'mg/m\u00b3', range: 8, decimals: 1 },
  { label: 'SUBSPACE CARRIER',    base: 402.8, unit: 'MHz',   range: 5,    decimals: 1 },
  { label: 'ION TRAIL SIGMA',     base: 0.038, unit: 'mSv',   range: 0.005, decimals: 3 },
  { label: 'PLASMA TEMP',         base: 12400, unit: 'K',     range: 400,  decimals: 0 },
  { label: 'WARP FIELD GEOMETRY', base: 99.1,  unit: '%',     range: 1.2,  decimals: 2 },
  { label: 'GRAVITON SHEAR',      base: 0.72,  unit: 'N/m\u00b2', range: 0.08, decimals: 3 },
  { label: 'EMP INTERFERENCE',    base: -42.3, unit: 'dBm',   range: 3,    decimals: 1 },
  { label: 'CHRONO-SYNC DELTA',   base: 0.0012, unit: 'ms',   range: 0.0003, decimals: 4 },
  { label: 'ANTIMATTER FLOW',     base: 88.5,  unit: 'kg/s',  range: 4,    decimals: 1 },
  { label: 'HULL TEMP DELTA',     base: 2.4,   unit: '\u00b0C/s', range: 0.6, decimals: 2 },
  { label: 'SENSOR RESOLUTION',   base: 0.003, unit: 'au',    range: 0.0005, decimals: 4 },
]

function buildTelemetryString(defs, offsets) {
  return defs.map((d, i) => {
    const val = d.base + offsets[i] * d.range * 2 - d.range
    const formatted = val.toFixed(d.decimals)
    return `\u25ba ${d.label}: ${formatted} ${d.unit}`
  }).join('    ')
}

// ─── System status indicators config ───────────────────────────────────────────
// Color derived from store state
function useSystemStatuses() {
  const { reactorOutput, shieldIntegrity, quantumCoherence, cloakActive, warpEnabled, combatMode, emergencyProtocol } = useDashboardStore()

  return useMemo(() => [
    {
      id: 'SYS-CORE',
      color: reactorOutput > 70 ? '#10b981' : reactorOutput > 40 ? '#f59e0b' : '#ef4444',
      status: reactorOutput > 70 ? 'NOMINAL' : reactorOutput > 40 ? 'DEGRADED' : 'CRITICAL',
    },
    {
      id: 'COMMS',
      color: cloakActive ? '#a855f7' : '#10b981',
      status: cloakActive ? 'MASKED' : 'ACTIVE',
    },
    {
      id: 'SENSORS',
      color: quantumCoherence > 60 ? '#10b981' : quantumCoherence > 30 ? '#f59e0b' : '#ef4444',
      status: quantumCoherence > 60 ? 'LOCK' : quantumCoherence > 30 ? 'FUZZY' : 'BLIND',
    },
    {
      id: 'DRIVE',
      color: warpEnabled ? '#00f5ff' : '#10b981',
      status: warpEnabled ? 'WARP' : 'IMPULSE',
    },
    {
      id: 'WEAPONS',
      color: combatMode ? '#ef4444' : emergencyProtocol ? '#f59e0b' : '#10b981',
      status: combatMode ? 'HOT' : emergencyProtocol ? 'ARMED' : 'SAFE',
    },
  ], [reactorOutput, shieldIntegrity, quantumCoherence, cloakActive, warpEnabled, combatMode, emergencyProtocol])
}

// ─── Blinking dot indicator ────────────────────────────────────────────────────
function StatusIndicator({ id, color, status }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <motion.div
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color, boxShadow: `0 0 5px ${color}` }}
        animate={{ opacity: [1, 0.25, 1], scale: [1, 0.85, 1] }}
        transition={{ duration: 1.4 + Math.random() * 0.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <span className="font-orbitron text-[8px] tracking-widest leading-none" style={{ color }}>
        {id}
      </span>
      <span className="font-mono text-[7px] tracking-wider" style={{ color: `${color}88` }}>
        [{status}]
      </span>
    </div>
  )
}

// ─── Scrolling marquee ─────────────────────────────────────────────────────────
function TelemetryMarquee({ text }) {
  // We duplicate the string so the loop is seamless
  const doubled = `${text}          ${text}`
  const charCount = text.length
  // ~18px per character at 8px font, scrolling at ~40px/s → duration in seconds
  const duration = charCount * 0.35

  return (
    <div className="overflow-hidden flex-1 mx-4 relative" style={{ maskImage: 'linear-gradient(90deg, transparent, black 6%, black 94%, transparent)' }}>
      <motion.div
        className="flex whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration, ease: 'linear', repeat: Infinity }}
        style={{ willChange: 'transform' }}
      >
        <span className="font-mono text-[9px] text-cyan-400/80 tracking-wider pr-8"
          style={{ textShadow: '0 0 6px rgba(0,245,255,0.4)' }}>
          {doubled}
        </span>
      </motion.div>
    </div>
  )
}

// ─── Grid reference display ────────────────────────────────────────────────────
function GridRef({ temporalDrift }) {
  // Slowly drift the coordinates based on temporalDrift (-5 to 5)
  // We use state that smoothly animates via framer
  const baseCoords = useRef({ x: -9.42, y: 3.81, z: 0.0 })

  const drift = temporalDrift / 5 // normalise to -1..1
  const x = (baseCoords.current.x + drift * 0.3).toFixed(2)
  const y = (baseCoords.current.y + drift * 0.2).toFixed(2)
  const z = (baseCoords.current.z + drift * 0.1).toFixed(2)

  const xSign = x >= 0 ? '+' : ''
  const ySign = y >= 0 ? '+' : ''
  const zSign = z >= 0 ? '' : ''

  return (
    <div className="flex flex-col justify-center leading-none gap-0.5">
      <span className="font-orbitron text-[7px] text-cyan-600/60 tracking-widest">GRID REF</span>
      <span className="font-mono text-[8px] text-cyan-300/80 tracking-wider"
        style={{ textShadow: '0 0 5px rgba(0,245,255,0.35)' }}>
        {'\u0394'}{xSign}{x} // {'\u03a8'}{ySign}{y} // {'\u03a9'}{zSign}{z}
      </span>
    </div>
  )
}

// ─── Signal lock indicator ─────────────────────────────────────────────────────
function SignalLock({ locked }) {
  return (
    <div className="flex items-center gap-1.5 pl-3"
      style={{ borderLeft: '1px solid rgba(0,245,255,0.12)' }}>
      <motion.div
        className="w-1.5 h-1.5 rounded-full"
        style={{
          backgroundColor: locked ? '#10b981' : '#ef4444',
          boxShadow: locked ? '0 0 6px #10b981' : '0 0 6px #ef4444',
        }}
        animate={locked
          ? { opacity: [1, 0.6, 1] }
          : { opacity: [1, 0.1, 1] }
        }
        transition={{ duration: locked ? 2 : 0.5, repeat: Infinity }}
      />
      <div className="flex flex-col leading-none gap-0.5">
        <span className="font-orbitron text-[7px] tracking-widest"
          style={{ color: locked ? '#10b981' : '#ef4444' }}>
          SIGNAL {locked ? 'LOCK' : 'LOST'}
        </span>
        <span className="font-mono text-[7px]"
          style={{ color: locked ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.5)' }}>
          {locked ? 'UPLINK STABLE' : 'SEARCHING...'}
        </span>
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function BottomBar() {
  const { temporalDrift, quantumCoherence, cloakActive } = useDashboardStore()
  const statuses = useSystemStatuses()

  // Telemetry offsets — drift slowly over time
  const [offsets, setOffsets] = useState(() =>
    TELEMETRY_DEFS.map(() => Math.random())
  )

  useEffect(() => {
    const id = setInterval(() => {
      setOffsets(prev =>
        prev.map(o => {
          const delta = (Math.random() - 0.5) * 0.06
          return Math.min(1, Math.max(0, o + delta))
        })
      )
    }, 2000)
    return () => clearInterval(id)
  }, [])

  const telemetryText = useMemo(
    () => buildTelemetryString(TELEMETRY_DEFS, offsets),
    [offsets]
  )

  // Signal lock drops when cloak is active or coherence is very low
  const signalLocked = !cloakActive && quantumCoherence > 20

  return (
    <div
      className="relative flex items-stretch w-full"
      style={{
        height: 36,
        background: '#030b11',
        borderTop: '1px solid rgba(0,245,255,0.15)',
        flexShrink: 0,
        zIndex: 100,
      }}
    >
      {/* Top-edge glow line */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.3) 30%, rgba(0,245,255,0.3) 70%, transparent)' }} />

      {/* ── LEFT: System status indicators ────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-4 shrink-0"
        style={{ borderRight: '1px solid rgba(0,245,255,0.10)' }}
      >
        {statuses.map(s => (
          <StatusIndicator key={s.id} id={s.id} color={s.color} status={s.status} />
        ))}
      </div>

      {/* ── CENTER: Scrolling telemetry marquee ───────────────────────── */}
      <TelemetryMarquee text={telemetryText} />

      {/* ── RIGHT: Grid ref + signal lock ─────────────────────────────── */}
      <div
        className="flex items-center gap-0 pr-4 shrink-0"
        style={{ borderLeft: '1px solid rgba(0,245,255,0.10)' }}
      >
        <div className="flex items-center gap-3 px-3">
          <GridRef temporalDrift={temporalDrift} />
          <SignalLock locked={signalLocked} />
        </div>
      </div>
    </div>
  )
}
