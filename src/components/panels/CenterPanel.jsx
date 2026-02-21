import { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDashboardStore } from '../../store/dashboardStore'
import { tachyonToColor, hexAlpha } from '../../utils/colors'
import { useSound } from '../../hooks/useSound'

const QuantumCore3D = lazy(() => import('../3d/QuantumCore3D'))

/** Hex type → color mapping */
const HEX_COLORS = {
  RELAY:  '#00f5ff',
  SENSOR: '#10b981',
  SHIELD: '#3b82f6',
  WEAPON: '#ef4444',
  POWER:  '#f59e0b',
  COMM:   '#a855f7',
}

// ─── Hex Grid ─────────────────────────────────────────────────────────────────

function HexCell({ hex, onToggle }) {
  const [tooltip, setTooltip] = useState(false)
  const color = hex.active ? (HEX_COLORS[hex.type] || '#00f5ff') : '#0a1628'
  const borderColor = hex.active ? color : 'rgba(0,245,255,0.08)'
  const intensity = hex.active ? (0.4 + hex.intensity * 0.6) : 0.15

  return (
    <div className="relative">
      <motion.div
        className="hex cursor-pointer"
        style={{
          width: 38,
          height: 44,
          background: hex.active
            ? `linear-gradient(135deg, ${hexAlpha(color, intensity * 0.5)}, ${hexAlpha(color, intensity * 0.15)})`
            : 'rgba(4,13,20,0.9)',
          border: `1px solid ${borderColor}`,
          boxShadow: hex.active
            ? `0 0 ${8 + hex.intensity * 12}px ${hexAlpha(color, 0.4)}, inset 0 0 8px ${hexAlpha(color, 0.15)}`
            : 'none',
          transition: 'box-shadow 0.3s ease, background 0.3s ease',
        }}
        whileTap={{ scale: 0.88 }}
        whileHover={{ scale: 1.08 }}
        onClick={() => onToggle(hex.id)}
        onMouseEnter={() => setTooltip(true)}
        onMouseLeave={() => setTooltip(false)}
      >
        {/* Inner glow dot when active */}
        {hex.active && (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ zIndex: 2 }}
          >
            <motion.div
              className="rounded-full"
              style={{
                width: 6,
                height: 6,
                background: color,
                boxShadow: `0 0 8px ${color}`,
              }}
              animate={{ opacity: [0.5, 1, 0.5], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.5 + hex.intensity, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        )}
      </motion.div>

      {/* Tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 pointer-events-none"
            style={{ bottom: '110%', left: '50%', transform: 'translateX(-50%)' }}
          >
            <div
              className="font-mono text-[9px] px-2 py-1 rounded whitespace-nowrap"
              style={{
                background: 'rgba(4,13,20,0.95)',
                border: `1px solid ${color}`,
                color,
                boxShadow: `0 0 8px ${hexAlpha(color, 0.4)}`,
              }}
            >
              <div className="font-bold tracking-widest">{hex.type}</div>
              <div style={{ opacity: 0.7 }}>INT: {(hex.intensity * 100).toFixed(0)}%</div>
              <div style={{ opacity: 0.5 }}>ID #{hex.id.toString().padStart(2, '0')}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function HexGrid({ hexStates, onToggle }) {
  // Arrange 42 hexes in a staggered honeycomb:
  // 7 columns, 6 rows — odd columns are offset down by half a hex height
  const COLS = 7
  const ROWS = 6
  const HEX_W = 38
  const HEX_H = 44
  const COL_GAP = 4
  const ROW_GAP = 2
  const COL_STEP = HEX_W + COL_GAP
  const ROW_STEP = HEX_H * 0.75 + ROW_GAP

  return (
    <div
      className="relative"
      style={{
        width: COLS * COL_STEP + HEX_W / 2,
        height: ROWS * ROW_STEP + HEX_H * 0.25,
      }}
    >
      {hexStates.map((hex, idx) => {
        const col = idx % COLS
        const row = Math.floor(idx / COLS)
        const x = col * COL_STEP + (row % 2 === 1 ? COL_STEP / 2 : 0)
        const y = row * ROW_STEP
        return (
          <div
            key={hex.id}
            className="absolute"
            style={{ left: x, top: y }}
          >
            <HexCell hex={hex} onToggle={onToggle} />
          </div>
        )
      })}
    </div>
  )
}

// ─── Sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ stream }) {
  const { values, color, label } = stream
  const W = 120
  const H = 36
  const pad = 2

  const min = Math.min(...values)
  const max = Math.max(...values) || 1
  const range = max - min || 1

  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (W - pad * 2)
    const y = pad + (1 - (v - min) / range) * (H - pad * 2)
    return `${x},${y}`
  }).join(' ')

  const lastVal = values[values.length - 1]

  return (
    <div
      className="flex flex-col rounded"
      style={{
        background: 'rgba(4,13,20,0.8)',
        border: `1px solid ${hexAlpha(color, 0.2)}`,
        padding: '4px 6px',
      }}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono text-[8px] tracking-widest truncate" style={{ color, opacity: 0.75 }}>
          {label}
        </span>
        <span className="font-orbitron text-[9px] font-bold" style={{ color }}>
          {lastVal.toFixed(0)}
        </span>
      </div>
      <svg width={W} height={H} style={{ overflow: 'visible' }}>
        {/* Fill gradient area */}
        <defs>
          <linearGradient id={`fill-${stream.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {/* Area fill */}
        <polyline
          points={`${points} ${W - pad},${H - pad} ${pad},${H - pad}`}
          fill={`url(#fill-${stream.id})`}
          stroke="none"
        />
        {/* Line */}
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 3px ${color})` }}
        />
        {/* Last point dot */}
        {(() => {
          const pts = points.split(' ')
          const last = pts[pts.length - 1].split(',')
          return (
            <circle
              cx={parseFloat(last[0])}
              cy={parseFloat(last[1])}
              r={2.5}
              fill={color}
              style={{ filter: `drop-shadow(0 0 4px ${color})` }}
            />
          )
        })()}
      </svg>
    </div>
  )
}

// ─── Threat Level Bar ─────────────────────────────────────────────────────────

function ThreatBar({ level }) {
  const segments = [0, 1, 2, 3, 4]
  const segColor = (i) => {
    if (i > level - 1) return 'rgba(0,245,255,0.06)'
    if (level <= 1) return '#10b981'
    if (level <= 3) return '#f59e0b'
    return '#ef4444'
  }
  const glowColor = level <= 1 ? '#10b981' : level <= 3 ? '#f59e0b' : '#ef4444'
  const label = level === 0 ? 'CLEAR' : level <= 1 ? 'MINIMAL' : level <= 2 ? 'ELEVATED' : level <= 3 ? 'GUARDED' : level <= 4 ? 'HIGH' : 'CRITICAL'

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-widest text-cyan-500/60">THREAT LEVEL</span>
        <span
          className="font-orbitron text-[9px] font-bold tracking-widest"
          style={{
            color: glowColor,
            textShadow: `0 0 8px ${glowColor}`,
            ...(level >= 4 && { animation: 'alertFlash 0.8s ease-in-out infinite' }),
          }}
        >
          {label}
        </span>
      </div>
      <div className="flex gap-1.5">
        {segments.map((i) => (
          <motion.div
            key={i}
            className="rounded-sm"
            style={{
              flex: 1,
              height: 8,
              background: segColor(i),
              border: `1px solid ${i <= level - 1 ? glowColor : 'rgba(0,245,255,0.1)'}`,
              boxShadow: i <= level - 1 ? `0 0 6px ${glowColor}` : 'none',
            }}
            animate={i <= level - 1 && level >= 4 ? { opacity: [1, 0.5, 1] } : {}}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Warp Charge Bar ──────────────────────────────────────────────────────────

function WarpChargeBar({ warpCharge, warpEnabled }) {
  const isReady = warpCharge >= 95
  const barColor = isReady ? '#10b981' : warpEnabled ? '#00f5ff' : '#3b82f6'

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-widest text-cyan-500/60">WARP DRIVE CHARGE</span>
        <AnimatePresence mode="wait">
          {isReady ? (
            <motion.span
              key="ready"
              className="font-orbitron text-xs font-black tracking-widest"
              style={{ color: '#10b981', textShadow: '0 0 12px #10b981, 0 0 24px #10b981' }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [1, 0.6, 1], scale: 1 }}
              transition={{ opacity: { duration: 0.7, repeat: Infinity }, scale: { duration: 0.2 } }}
            >
              WARP READY
            </motion.span>
          ) : (
            <motion.span
              key="charge"
              className="font-orbitron text-xs"
              style={{ color: barColor }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {warpCharge.toFixed(0)}%
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Bar track */}
      <div
        className="relative rounded overflow-hidden"
        style={{
          height: 16,
          background: 'rgba(0,245,255,0.04)',
          border: `1px solid ${hexAlpha(barColor, 0.25)}`,
        }}
      >
        {/* Animated fill */}
        <motion.div
          className="absolute inset-y-0 left-0 rounded"
          style={{ width: `${warpCharge}%` }}
          animate={{ width: `${warpCharge}%` }}
          transition={{ duration: 0.4, ease: 'linear' }}
        >
          {/* Static fill */}
          <div
            className="absolute inset-0"
            style={{
              background: isReady
                ? `linear-gradient(90deg, ${hexAlpha('#10b981', 0.6)}, #10b981)`
                : `linear-gradient(90deg, ${hexAlpha(barColor, 0.3)}, ${hexAlpha(barColor, 0.7)})`,
              boxShadow: `inset 0 0 8px ${hexAlpha(barColor, 0.3)}`,
            }}
          />
          {/* Flowing shimmer when enabled */}
          {warpEnabled && (
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ borderRadius: 'inherit' }}
            >
              <div
                className="absolute inset-y-0 w-1/3 flow-right"
                style={{
                  background: `linear-gradient(90deg, transparent, ${hexAlpha(barColor, 0.8)}, transparent)`,
                  animation: 'flowRight 1.2s linear infinite',
                }}
              />
            </div>
          )}
        </motion.div>

        {/* Charge tick marks */}
        {[25, 50, 75].map((pct) => (
          <div
            key={pct}
            className="absolute top-0 bottom-0 w-px"
            style={{
              left: `${pct}%`,
              background: 'rgba(0,245,255,0.15)',
            }}
          />
        ))}

        {/* Warp ready full glow */}
        {isReady && (
          <motion.div
            className="absolute inset-0"
            style={{ background: hexAlpha('#10b981', 0.15) }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.7, repeat: Infinity }}
          />
        )}
      </div>

      {/* Status dots */}
      <div className="flex gap-3 items-center">
        <div className="flex gap-1 items-center">
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: warpEnabled ? barColor : 'rgba(0,245,255,0.15)',
              boxShadow: warpEnabled ? `0 0 5px ${barColor}` : 'none',
            }}
          />
          <span className="font-mono text-[8px] tracking-widest" style={{ color: warpEnabled ? barColor : 'rgba(0,245,255,0.3)' }}>
            {warpEnabled ? 'CHARGING' : 'STANDBY'}
          </span>
        </div>
        {isReady && (
          <motion.span
            className="font-mono text-[8px] tracking-widest"
            style={{ color: '#10b981' }}
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            JUMP AVAILABLE
          </motion.span>
        )}
      </div>
    </div>
  )
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function CenterPanel() {
  const {
    reactorOutput,
    tachyonFrequency,
    darkMatterDensity,
    warpEnabled,
    warpCharge,
    combatMode,
    cloakActive,
    emergencyProtocol,
    sectorThreatLevel,
    anomalyCount,
    activeProbes,
    hexStates,
    sectorDesignation,
    dataStreams,
    toggleHex,
    tickDataStreams,
  } = useDashboardStore()

  const { soundEngine, ensureStarted } = useSound()

  // Tick data streams every 500ms
  useEffect(() => {
    const id = setInterval(() => {
      tickDataStreams()
    }, 500)
    return () => clearInterval(id)
  }, [tickDataStreams])

  const handleHexToggle = useCallback((id) => {
    const hex = hexStates.find(h => h.id === id)
    toggleHex(id)
    ensureStarted().then(() => soundEngine.playHexClick(hex?.type || 'RELAY'))
  }, [hexStates, toggleHex, ensureStarted, soundEngine])

  const coreColor = combatMode ? '#ef4444' : tachyonToColor(tachyonFrequency)

  return (
    <div
      className={`panel h-full flex flex-col overflow-hidden ${emergencyProtocol ? 'alert-flash box-glow-alert' : 'box-glow-cyan'}`}
      style={{ minWidth: 0 }}
    >
      {/* Emergency protocol border flash */}
      {emergencyProtocol && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            border: '2px solid rgba(239,68,68,0.6)',
            boxShadow: '0 0 30px rgba(239,68,68,0.2), inset 0 0 30px rgba(239,68,68,0.05)',
            animation: 'alertFlash 0.6s ease-in-out infinite',
          }}
        />
      )}

      {/* ── TOP: SECTOR OVERVIEW HEADER ─────────────────────────────────── */}
      <div
        className="flex-none px-4 py-3"
        style={{
          borderBottom: '1px solid rgba(0,245,255,0.08)',
          background: 'linear-gradient(180deg, rgba(0,245,255,0.03) 0%, transparent 100%)',
        }}
      >
        {/* Sector designation */}
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex flex-col">
            <span className="font-mono text-[8px] tracking-[0.3em] text-cyan-500/40 mb-0.5">SECTOR DESIGNATION</span>
            <motion.h1
              className="font-orbitron font-black leading-none"
              style={{
                fontSize: 'clamp(20px, 3vw, 30px)',
                color: coreColor,
                textShadow: `0 0 20px ${coreColor}, 0 0 40px ${hexAlpha(coreColor, 0.4)}`,
                letterSpacing: '0.1em',
              }}
              animate={{
                textShadow: [
                  `0 0 20px ${coreColor}, 0 0 40px ${hexAlpha(coreColor, 0.4)}`,
                  `0 0 30px ${coreColor}, 0 0 60px ${hexAlpha(coreColor, 0.6)}`,
                  `0 0 20px ${coreColor}, 0 0 40px ${hexAlpha(coreColor, 0.4)}`,
                ],
              }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              {sectorDesignation}
            </motion.h1>
          </div>

          {/* Probe + anomaly stats */}
          <div className="flex gap-4 flex-none">
            <div className="flex flex-col items-end">
              <span className="font-mono text-[8px] tracking-widest text-cyan-500/40">ACTIVE PROBES</span>
              <span
                className="font-orbitron text-lg font-bold glow-cyan"
                style={{ color: '#00f5ff' }}
              >
                {activeProbes.toString().padStart(2, '0')}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-mono text-[8px] tracking-widest text-cyan-500/40">ANOMALIES</span>
              <span
                className="font-orbitron text-lg font-bold"
                style={{
                  color: anomalyCount > 3 ? '#ef4444' : anomalyCount > 1 ? '#f59e0b' : '#10b981',
                  textShadow: `0 0 10px ${anomalyCount > 3 ? '#ef4444' : anomalyCount > 1 ? '#f59e0b' : '#10b981'}`,
                }}
              >
                {anomalyCount.toString().padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* Threat bar */}
        <ThreatBar level={sectorThreatLevel} />

        {/* Mode flags */}
        <div className="flex gap-2 mt-2 flex-wrap">
          {combatMode && (
            <motion.span
              className="font-mono text-[8px] tracking-widest px-2 py-0.5 rounded"
              style={{
                color: '#ef4444',
                border: '1px solid rgba(239,68,68,0.4)',
                background: 'rgba(239,68,68,0.08)',
              }}
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              COMBAT MODE
            </motion.span>
          )}
          {cloakActive && (
            <span
              className="font-mono text-[8px] tracking-widest px-2 py-0.5 rounded"
              style={{
                color: '#a855f7',
                border: '1px solid rgba(168,85,247,0.4)',
                background: 'rgba(168,85,247,0.08)',
              }}
            >
              CLOAK ACTIVE
            </span>
          )}
          {emergencyProtocol && (
            <motion.span
              className="font-mono text-[8px] tracking-widest px-2 py-0.5 rounded"
              style={{
                color: '#ef4444',
                border: '1px solid rgba(239,68,68,0.6)',
                background: 'rgba(239,68,68,0.15)',
              }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
            >
              !! EMERGENCY PROTOCOL ACTIVE !!
            </motion.span>
          )}
        </div>
      </div>

      {/* ── CENTER TOP: QUANTUM CORE VISUALIZER ─────────────────────────── */}
      <div
        className="flex-none flex flex-col items-center py-4"
        style={{ borderBottom: '1px solid rgba(0,245,255,0.06)' }}
      >
        {/* Section label */}
        <div className="flex items-center gap-3 mb-3 w-full px-4">
          <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, transparent, ${hexAlpha(coreColor, 0.4)})` }} />
          <span className="font-mono text-[9px] tracking-[0.3em] text-cyan-500/40">QUANTUM CORE VISUALIZER</span>
          <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${hexAlpha(coreColor, 0.4)}, transparent)` }} />
        </div>

        <Suspense fallback={
          <div style={{ width: 340, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: 'monospace', fontSize: 9, color: '#00f5ff', opacity: 0.4, letterSpacing: '0.2em' }}>INITIALIZING CORE...</span>
          </div>
        }>
          <QuantumCore3D
            reactorOutput={reactorOutput}
            tachyonFrequency={tachyonFrequency}
            warpEnabled={warpEnabled}
            combatMode={combatMode}
            emergencyProtocol={emergencyProtocol}
            darkMatterDensity={darkMatterDensity}
          />
        </Suspense>

        {/* Tachyon frequency readout below core */}
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[8px] tracking-widest text-cyan-500/40">TACHYON FREQ</span>
            <span className="font-orbitron text-sm font-bold" style={{ color: coreColor }}>
              {tachyonFrequency.toFixed(1)} <span className="text-[9px] opacity-60">GHz</span>
            </span>
          </div>
          <div className="w-px h-3" style={{ background: 'rgba(0,245,255,0.2)' }} />
          <div className="flex items-center gap-2">
            <span className="font-mono text-[8px] tracking-widest text-cyan-500/40">COHERENCE</span>
            <span className="font-orbitron text-sm font-bold" style={{ color: '#a855f7' }}>
              {Math.round(reactorOutput * 0.82)}%
            </span>
          </div>
        </div>
      </div>

      {/* ── CENTER: HEX GRID TACTICAL MAP ───────────────────────────────── */}
      <div
        className="flex-1 flex flex-col overflow-hidden"
        style={{ borderBottom: '1px solid rgba(0,245,255,0.06)', minHeight: 0 }}
      >
        <div className="flex items-center gap-3 px-4 pt-3 pb-2 flex-none">
          <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.3))' }} />
          <span className="font-mono text-[9px] tracking-[0.3em] text-cyan-500/40">TACTICAL SECTOR OVERLAY</span>
          <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(0,245,255,0.3), transparent)' }} />
        </div>

        {/* Hex type legend */}
        <div className="flex gap-2 px-4 pb-2 flex-wrap flex-none">
          {Object.entries(HEX_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-sm" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />
              <span className="font-mono text-[7px] tracking-widest" style={{ color, opacity: 0.7 }}>{type}</span>
            </div>
          ))}
        </div>

        {/* Hex grid container — scrollable if needed */}
        <div
          className="flex-1 overflow-auto flex items-start justify-center px-4 pb-3"
          style={{ minHeight: 0 }}
        >
          <div className="grid-lines rounded p-3" style={{ background: 'rgba(0,0,0,0.2)' }}>
            <HexGrid hexStates={hexStates} onToggle={handleHexToggle} />
          </div>
        </div>
      </div>

      {/* ── BOTTOM: WARP DRIVE + DATA STREAMS ───────────────────────────── */}
      <div className="flex-none px-4 py-3 space-y-3">
        {/* Warp charge */}
        <WarpChargeBar warpCharge={warpCharge} warpEnabled={warpEnabled} />

        {/* Data streams divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.2))' }} />
          <span className="font-mono text-[8px] tracking-[0.25em] text-cyan-500/30">LIVE DATA STREAMS</span>
          <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(0,245,255,0.2), transparent)' }} />
        </div>

        {/* 6 sparklines — 2 rows of 3 */}
        <div className="grid grid-cols-3 gap-2">
          {dataStreams.map((stream) => (
            <Sparkline key={stream.id} stream={stream} />
          ))}
        </div>
      </div>
    </div>
  )
}
