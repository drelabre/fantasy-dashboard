import React, { useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDashboardStore } from '../../store/dashboardStore'
import { useSound } from '../../hooks/useSound'

// ─── Utility: polar-to-cartesian for SVG arcs ───────────────────────────────
function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function arcPath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end   = polarToCartesian(cx, cy, r, startAngle)
  const large = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`
}

// ─── Corner accent lines ─────────────────────────────────────────────────────
function CornerAccents({ color = '#00f5ff', size = 10 }) {
  const s = {
    position: 'absolute',
    width: size,
    height: size,
    border: `1px solid ${color}`,
    pointerEvents: 'none',
  }
  return (
    <>
      <span style={{ ...s, top: 0, left: 0, borderRight: 'none', borderBottom: 'none' }} />
      <span style={{ ...s, top: 0, right: 0, borderLeft: 'none', borderBottom: 'none' }} />
      <span style={{ ...s, bottom: 0, left: 0, borderRight: 'none', borderTop: 'none' }} />
      <span style={{ ...s, bottom: 0, right: 0, borderLeft: 'none', borderTop: 'none' }} />
    </>
  )
}

// ─── Section card wrapper ────────────────────────────────────────────────────
function SectionCard({ children, borderColor, glowClass, className = '' }) {
  return (
    <div
      className={`relative rounded-sm p-3 mb-3 ${glowClass} ${className}`}
      style={{
        background: 'var(--color-bg-card)',
        border: `1px solid ${borderColor}`,
      }}
    >
      <CornerAccents color={borderColor} size={12} />
      {children}
    </div>
  )
}

// ─── Section title bar ───────────────────────────────────────────────────────
function SectionTitle({ children, glowClass, color }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div style={{ width: 3, height: 14, background: color, boxShadow: `0 0 6px ${color}` }} />
      <span
        className={`font-orbitron text-xs tracking-widest uppercase ${glowClass}`}
        style={{ color, letterSpacing: '0.15em' }}
      >
        {children}
      </span>
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${color}40, transparent)` }} />
    </div>
  )
}

// ─── Animated value display ──────────────────────────────────────────────────
function AnimatedValue({ value, className, style }) {
  return (
    <motion.span
      key={Math.round(value)}
      initial={{ opacity: 0.4, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={className}
      style={style}
    >
      {value}
    </motion.span>
  )
}

// ─── 1. REACTOR CONTROL ──────────────────────────────────────────────────────
function ReactorControl() {
  const reactorOutput    = useDashboardStore(s => s.reactorOutput)
  const setReactorOutput = useDashboardStore(s => s.setReactorOutput)
  const quantumLock      = useDashboardStore(s => s.quantumLock)
  const { soundEngine, ensureStarted } = useSound()

  const handleReactorChange = useCallback((val) => {
    setReactorOutput(val)
    ensureStarted().then(() => soundEngine.setReactorPitch(val))
  }, [setReactorOutput, ensureStarted, soundEngine])

  const thermal  = Math.round(2800 + reactorOutput * 42)
  const pressure = (1.2 + reactorOutput * 0.087).toFixed(1)

  // Arc geometry — 220° sweep, starts at 160° ends at 380° (220° = -140° to 80° from top)
  const cx = 70, cy = 70, r = 52
  const startAngle = 140
  const endAngle   = 400
  const sweepAngle = endAngle - startAngle       // 260°
  const fillEnd    = startAngle + (reactorOutput / 100) * sweepAngle

  const trackPath = arcPath(cx, cy, r, startAngle, endAngle)
  const fillPath  = reactorOutput > 0 ? arcPath(cx, cy, r, startAngle, fillEnd) : null

  const isCritical = reactorOutput > 90

  return (
    <SectionCard borderColor="rgba(255,107,53,0.4)" glowClass="box-glow-plasma">
      <SectionTitle glowClass="glow-plasma" color="#ff6b35">
        REACTOR CORE // UNIT PRIME
      </SectionTitle>

      <div className="flex flex-col items-center">
        {/* SVG circular gauge */}
        <div className="relative mb-2">
          <svg width={140} height={140} viewBox="0 0 140 140">
            {/* Outer decorative ring */}
            <circle cx={cx} cy={cy} r={62} fill="none" stroke="rgba(255,107,53,0.08)" strokeWidth={1} />
            {/* Tick marks */}
            {Array.from({ length: 11 }).map((_, i) => {
              const angle = startAngle + (i / 10) * sweepAngle
              const inner = polarToCartesian(cx, cy, 56, angle)
              const outer = polarToCartesian(cx, cy, 60, angle)
              return (
                <line
                  key={i}
                  x1={inner.x} y1={inner.y}
                  x2={outer.x} y2={outer.y}
                  stroke={i === 10 && isCritical ? '#ef4444' : 'rgba(255,107,53,0.4)'}
                  strokeWidth={i % 5 === 0 ? 2 : 1}
                />
              )
            })}
            {/* Track arc */}
            <path
              d={trackPath}
              fill="none"
              stroke="rgba(255,107,53,0.12)"
              strokeWidth={6}
              strokeLinecap="round"
            />
            {/* Fill arc */}
            {fillPath && (
              <motion.path
                d={fillPath}
                fill="none"
                stroke={isCritical ? '#ef4444' : '#ff6b35'}
                strokeWidth={6}
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 ${isCritical ? 8 : 4}px ${isCritical ? '#ef4444' : '#ff6b35'})`,
                }}
                initial={false}
                animate={{ opacity: isCritical ? [1, 0.5, 1] : 1 }}
                transition={isCritical ? { duration: 0.6, repeat: Infinity } : {}}
              />
            )}
            {/* Inner glow circle */}
            <circle
              cx={cx} cy={cy} r={40}
              fill={`radial-gradient(circle, rgba(255,107,53,${reactorOutput / 400}) 0%, transparent 70%)`}
            />
            <circle cx={cx} cy={cy} r={40} fill="rgba(255,107,53,0.04)" />
            {/* Center value */}
            <text x={cx} y={cy - 8} textAnchor="middle" fill="#ff6b35"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 22, fontWeight: 700,
                filter: 'drop-shadow(0 0 6px #ff6b35)' }}>
              {Math.round(reactorOutput)}
            </text>
            <text x={cx} y={cy + 6} textAnchor="middle" fill="rgba(255,107,53,0.8)"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 9 }}>
              %
            </text>
            <text x={cx} y={cy + 20} textAnchor="middle" fill="rgba(255,107,53,0.5)"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 7, letterSpacing: '0.1em' }}>
              MW OUTPUT
            </text>
          </svg>
        </div>

        {/* Critical warning */}
        <AnimatePresence>
          {isCritical && (
            <motion.div
              initial={{ opacity: 0, scaleX: 0.8 }}
              animate={{ opacity: [1, 0.5, 1], scaleX: 1 }}
              exit={{ opacity: 0, scaleX: 0.8 }}
              transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
              className="alert-flash mb-2 w-full text-center py-1 rounded-sm"
              style={{
                border: '1px solid #ef4444',
                color: '#ef4444',
                fontFamily: 'Orbitron, monospace',
                fontSize: 9,
                letterSpacing: '0.2em',
                textShadow: '0 0 8px #ef4444',
              }}
            >
              ⚠ CRITICAL LOAD — THERMAL RUNAWAY RISK
            </motion.div>
          )}
        </AnimatePresence>

        {/* Slider */}
        <div className="w-full mb-3">
          <input
            type="range"
            min={0} max={100} step={1}
            value={reactorOutput}
            onChange={e => handleReactorChange(Number(e.target.value))}
            className="plasma-slider w-full"
            disabled={quantumLock}
            style={{ opacity: quantumLock ? 0.35 : 1 }}
          />
        </div>

        {/* Readout grid */}
        <div className="w-full grid grid-cols-2 gap-2">
          <div
            className="rounded-sm p-2"
            style={{ background: 'rgba(255,107,53,0.06)', border: '1px solid rgba(255,107,53,0.15)' }}
          >
            <div className="font-mono text-xs" style={{ color: 'rgba(255,107,53,0.5)', fontSize: 8, letterSpacing: '0.1em' }}>
              THERMAL
            </div>
            <div className="font-orbitron" style={{ color: '#ff6b35', fontSize: 11, marginTop: 2 }}>
              <AnimatedValue value={thermal.toLocaleString()} />
              <span style={{ color: 'rgba(255,107,53,0.6)', fontSize: 9 }}> °K</span>
            </div>
          </div>
          <div
            className="rounded-sm p-2"
            style={{ background: 'rgba(255,107,53,0.06)', border: '1px solid rgba(255,107,53,0.15)' }}
          >
            <div className="font-mono text-xs" style={{ color: 'rgba(255,107,53,0.5)', fontSize: 8, letterSpacing: '0.1em' }}>
              PRESSURE
            </div>
            <div className="font-orbitron" style={{ color: '#ff6b35', fontSize: 11, marginTop: 2 }}>
              <AnimatedValue value={pressure} />
              <span style={{ color: 'rgba(255,107,53,0.6)', fontSize: 9 }}> bar</span>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  )
}

// ─── 2. SHIELD MATRIX ────────────────────────────────────────────────────────
function ShieldMatrix() {
  const shieldIntegrity    = useDashboardStore(s => s.shieldIntegrity)
  const setShieldIntegrity = useDashboardStore(s => s.setShieldIntegrity)
  const quantumLock        = useDashboardStore(s => s.quantumLock)

  const cx = 70, cy = 70, r = 52
  const startAngle = 140
  const endAngle   = 400
  const sweepAngle = endAngle - startAngle
  const fillEnd    = startAngle + (shieldIntegrity / 100) * sweepAngle

  const trackPath = arcPath(cx, cy, r, startAngle, endAngle)
  const fillPath  = shieldIntegrity > 0 ? arcPath(cx, cy, r, startAngle, fillEnd) : null

  const breachRisk = shieldIntegrity >= 70 ? 'LOW'
    : shieldIntegrity >= 40 ? 'MED'
    : 'HIGH'
  const breachColor = shieldIntegrity >= 70 ? '#00f5ff'
    : shieldIntegrity >= 40 ? '#f59e0b'
    : '#ef4444'

  // Segment health: top, port, starboard, aft — each offset by a small factor
  const segments = [
    { label: 'TOP', factor: 1.0 },
    { label: 'PORT', factor: 0.92 },
    { label: 'STBD', factor: 0.96 },
    { label: 'AFT', factor: 0.88 },
  ]

  function segColor(val) {
    if (val >= 70) return '#00f5ff'
    if (val >= 40) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <SectionCard borderColor="rgba(0,245,255,0.35)" glowClass="box-glow-cyan">
      <SectionTitle glowClass="glow-cyan" color="#00f5ff">
        SHIELD MATRIX // ARRAY-9
      </SectionTitle>

      <div className="flex flex-col items-center">
        {/* SVG circular gauge */}
        <div className="relative mb-2">
          <svg width={140} height={140} viewBox="0 0 140 140">
            {/* Outer ring */}
            <circle cx={cx} cy={cy} r={62} fill="none" stroke="rgba(0,245,255,0.07)" strokeWidth={1} />
            {/* Tick marks */}
            {Array.from({ length: 11 }).map((_, i) => {
              const angle = startAngle + (i / 10) * sweepAngle
              const inner = polarToCartesian(cx, cy, 56, angle)
              const outer = polarToCartesian(cx, cy, 60, angle)
              return (
                <line
                  key={i}
                  x1={inner.x} y1={inner.y}
                  x2={outer.x} y2={outer.y}
                  stroke="rgba(0,245,255,0.3)"
                  strokeWidth={i % 5 === 0 ? 2 : 1}
                />
              )
            })}
            {/* Track */}
            <path d={trackPath} fill="none" stroke="rgba(0,245,255,0.1)" strokeWidth={6} strokeLinecap="round" />
            {/* Fill */}
            {fillPath && (
              <path
                d={fillPath}
                fill="none"
                stroke="#00f5ff"
                strokeWidth={6}
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 0 5px #00f5ff)' }}
              />
            )}
            {/* Inner fill */}
            <circle cx={cx} cy={cy} r={40} fill="rgba(0,245,255,0.03)" />
            {/* Center */}
            <text x={cx} y={cy - 8} textAnchor="middle" fill="#00f5ff"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 22, fontWeight: 700,
                filter: 'drop-shadow(0 0 6px #00f5ff)' }}>
              {Math.round(shieldIntegrity)}
            </text>
            <text x={cx} y={cy + 6} textAnchor="middle" fill="rgba(0,245,255,0.7)"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 9 }}>
              %
            </text>
            <text x={cx} y={cy + 20} textAnchor="middle" fill="rgba(0,245,255,0.45)"
              style={{ fontFamily: 'Orbitron, monospace', fontSize: 7, letterSpacing: '0.1em' }}>
              INTEGRITY
            </text>
          </svg>
        </div>

        {/* Hull breach risk */}
        <div
          className="w-full text-center py-1 rounded-sm mb-3 font-orbitron"
          style={{
            border: `1px solid ${breachColor}40`,
            background: `${breachColor}0a`,
            color: breachColor,
            fontSize: 9,
            letterSpacing: '0.2em',
            textShadow: `0 0 8px ${breachColor}`,
          }}
        >
          HULL BREACH RISK: {breachRisk}
        </div>

        {/* Slider */}
        <div className="w-full mb-3">
          <input
            type="range"
            min={0} max={100} step={1}
            value={shieldIntegrity}
            onChange={e => setShieldIntegrity(Number(e.target.value))}
            className="w-full"
            disabled={quantumLock}
            style={{ opacity: quantumLock ? 0.35 : 1 }}
          />
        </div>

        {/* Shield segment indicators */}
        <div className="w-full grid grid-cols-4 gap-1">
          {segments.map(seg => {
            const val = Math.min(100, Math.max(0, shieldIntegrity * seg.factor))
            const col = segColor(val)
            return (
              <div key={seg.label} className="flex flex-col items-center gap-1">
                <div
                  className="rounded-sm w-full"
                  style={{
                    height: 28,
                    background: `${col}15`,
                    border: `1px solid ${col}50`,
                    boxShadow: `0 0 6px ${col}30`,
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* fill bar from bottom */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: `${val}%`,
                      background: `${col}25`,
                      borderTop: `1px solid ${col}80`,
                      transition: 'height 0.4s ease',
                    }}
                  />
                </div>
                <span style={{ color: col, fontFamily: 'Orbitron, monospace', fontSize: 7, letterSpacing: '0.08em' }}>
                  {seg.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </SectionCard>
  )
}

// ─── 3. QUANTUM SYSTEMS ──────────────────────────────────────────────────────
function QuantumSystems() {
  const quantumCoherence    = useDashboardStore(s => s.quantumCoherence)
  const setQuantumCoherence = useDashboardStore(s => s.setQuantumCoherence)
  const neuralSyncRate      = useDashboardStore(s => s.neuralSyncRate)
  const setNeuralSyncRate   = useDashboardStore(s => s.setNeuralSyncRate)
  const quantumLock         = useDashboardStore(s => s.quantumLock)

  const SEGMENTS = 20
  const filledCount = Math.round((quantumCoherence / 100) * SEGMENTS)
  const decoherenceRate = ((100 - quantumCoherence) * 3.7).toFixed(1)

  return (
    <SectionCard borderColor="rgba(168,85,247,0.35)" glowClass="box-glow-neural">
      <SectionTitle glowClass="glow-neural" color="#a855f7">
        QUANTUM COHERENCE // ψ-FIELD
      </SectionTitle>

      {/* Segmented bar */}
      <div className="mb-1">
        <div className="flex gap-0.5 mb-1">
          {Array.from({ length: SEGMENTS }).map((_, i) => {
            const active = i < filledCount
            // Color gradient from blue-purple to bright purple
            const intensity = i / SEGMENTS
            const col = active ? `hsl(${280 - intensity * 20}, 80%, ${50 + intensity * 15}%)` : 'transparent'
            return (
              <motion.div
                key={i}
                animate={active
                  ? { opacity: 1, boxShadow: '0 0 4px #a855f7' }
                  : { opacity: 0.15, boxShadow: 'none' }}
                transition={{ duration: 0.15, delay: i * 0.008 }}
                style={{
                  flex: 1,
                  height: 14,
                  background: active ? col : 'rgba(168,85,247,0.08)',
                  border: `1px solid ${active ? '#a855f780' : 'rgba(168,85,247,0.15)'}`,
                  borderRadius: 1,
                }}
              />
            )
          })}
        </div>
        <div className="flex justify-between">
          <span style={{ fontFamily: 'monospace', fontSize: 8, color: 'rgba(168,85,247,0.4)' }}>0%</span>
          <span className="glow-neural font-orbitron" style={{ fontSize: 10, color: '#a855f7' }}>
            {Math.round(quantumCoherence)}%
          </span>
          <span style={{ fontFamily: 'monospace', fontSize: 8, color: 'rgba(168,85,247,0.4)' }}>100%</span>
        </div>
      </div>

      {/* Decoherence readout */}
      <div
        className="w-full py-1 px-2 rounded-sm mb-3 font-mono"
        style={{
          background: 'rgba(168,85,247,0.07)',
          border: '1px solid rgba(168,85,247,0.2)',
          fontSize: 9,
          color: 'rgba(168,85,247,0.7)',
          letterSpacing: '0.1em',
        }}
      >
        DECOHERENCE RATE:{' '}
        <span className="glow-neural" style={{ color: '#a855f7', fontWeight: 700 }}>
          {decoherenceRate} ms
        </span>
        {' '}— FIELD STABILITY: {quantumCoherence > 70 ? 'NOMINAL' : quantumCoherence > 40 ? 'DEGRADED' : 'CRITICAL'}
      </div>

      {/* Quantum coherence slider */}
      <div className="mb-3">
        <div style={{ color: 'rgba(168,85,247,0.5)', fontFamily: 'Orbitron, monospace', fontSize: 8, letterSpacing: '0.12em', marginBottom: 4 }}>
          ψ-FIELD AMPLITUDE
        </div>
        <input
          type="range"
          min={0} max={100} step={1}
          value={quantumCoherence}
          onChange={e => setQuantumCoherence(Number(e.target.value))}
          className="neural-slider w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
      </div>

      {/* Neural sync sub-slider */}
      <div
        className="rounded-sm p-2"
        style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)' }}
      >
        <div className="flex justify-between items-center mb-2">
          <span style={{ color: 'rgba(245,158,11,0.6)', fontFamily: 'Orbitron, monospace', fontSize: 8, letterSpacing: '0.12em' }}>
            NEURAL SYNC
          </span>
          <span className="glow-amber font-orbitron" style={{ color: '#f59e0b', fontSize: 10 }}>
            {Math.round(neuralSyncRate)}%
          </span>
        </div>
        <input
          type="range"
          min={0} max={100} step={1}
          value={neuralSyncRate}
          onChange={e => setNeuralSyncRate(Number(e.target.value))}
          className="amber-slider w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
        <div className="flex justify-between mt-1">
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(245,158,11,0.3)' }}>DESYNCED</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(245,158,11,0.3)' }}>ENTANGLED</span>
        </div>
      </div>
    </SectionCard>
  )
}

// ─── 4. PHASE COUPLING ───────────────────────────────────────────────────────
function PhaseCoupling() {
  const phaseCoupling    = useDashboardStore(s => s.phaseCoupling)
  const setPhaseCoupling = useDashboardStore(s => s.setPhaseCoupling)
  const quantumLock      = useDashboardStore(s => s.quantumLock)

  const couplingHz = (phaseCoupling * 2.47 + 10.3).toFixed(2)

  // Concentric rings: 4 rings, each fills proportionally
  const rings = [
    { r: 48, maxFill: 100, label: 'OUTER' },
    { r: 36, maxFill: 85,  label: 'MID-2' },
    { r: 24, maxFill: 70,  label: 'MID-1' },
    { r: 13, maxFill: 55,  label: 'CORE'  },
  ]

  const cx = 60, cy = 60

  return (
    <SectionCard borderColor="rgba(16,185,129,0.35)" glowClass="box-glow-quantum">
      <SectionTitle glowClass="glow-quantum" color="#10b981">
        PHASE COUPLING // MANIFOLD-Δ
      </SectionTitle>

      <div className="flex items-center gap-3 mb-3">
        {/* Concentric rings SVG */}
        <div className="flex-shrink-0">
          <svg width={120} height={120} viewBox="0 0 120 120">
            {/* Static base rings */}
            {rings.map(ring => (
              <circle key={ring.r + '-bg'} cx={cx} cy={cy} r={ring.r}
                fill="none" stroke="rgba(16,185,129,0.08)" strokeWidth={6} />
            ))}

            {/* Filled arcs — proportional to phaseCoupling */}
            {rings.map((ring, i) => {
              const threshold = ring.maxFill
              const fill = Math.min(phaseCoupling, threshold) / threshold
              if (fill <= 0) return null

              const sweep = fill * 360
              // Rotate by -90 so arc starts at top
              const startA = -90
              const endA   = startA + sweep

              // For full circle use a special case
              if (sweep >= 359.9) {
                return (
                  <circle key={ring.r} cx={cx} cy={cy} r={ring.r}
                    fill="none"
                    stroke={`hsl(${158 + i * 8}, 80%, ${45 + i * 4}%)`}
                    strokeWidth={6}
                    style={{ filter: 'drop-shadow(0 0 4px #10b981)' }}
                  />
                )
              }

              const start = polarToCartesian(cx, cy, ring.r, startA)
              const end   = polarToCartesian(cx, cy, ring.r, endA)
              const large = sweep > 180 ? 1 : 0

              return (
                <motion.path
                  key={ring.r}
                  d={`M ${start.x} ${start.y} A ${ring.r} ${ring.r} 0 ${large} 1 ${end.x} ${end.y}`}
                  fill="none"
                  stroke={`hsl(${158 + i * 8}, 80%, ${45 + i * 4}%)`}
                  strokeWidth={6}
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    opacity: [0.8, 1, 0.8],
                  }}
                  transition={{ duration: 2 + i * 0.5, repeat: Infinity }}
                  style={{ filter: `drop-shadow(0 0 ${3 + i}px #10b981)` }}
                />
              )
            })}

            {/* Center dot */}
            <circle cx={cx} cy={cy} r={4}
              fill="#10b981"
              style={{ filter: 'drop-shadow(0 0 6px #10b981)' }}
            />

            {/* Ring labels */}
            {rings.map((ring, i) => {
              const pos = polarToCartesian(cx, cy, ring.r, -90 - 20)
              return (
                <text key={ring.label} x={pos.x} y={pos.y}
                  textAnchor="middle"
                  fill="rgba(16,185,129,0.4)"
                  style={{ fontFamily: 'monospace', fontSize: 5 }}>
                  {ring.label}
                </text>
              )
            })}
          </svg>
        </div>

        {/* Right side readouts */}
        <div className="flex flex-col gap-2 flex-1">
          <div
            className="rounded-sm p-2"
            style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}
          >
            <div style={{ color: 'rgba(16,185,129,0.5)', fontFamily: 'Orbitron, monospace', fontSize: 7, letterSpacing: '0.1em' }}>
              COUPLING
            </div>
            <div className="glow-quantum font-orbitron" style={{ color: '#10b981', fontSize: 18, fontWeight: 700 }}>
              {Math.round(phaseCoupling)}%
            </div>
          </div>
          <div
            className="rounded-sm p-2"
            style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}
          >
            <div style={{ color: 'rgba(16,185,129,0.5)', fontFamily: 'Orbitron, monospace', fontSize: 7, letterSpacing: '0.1em' }}>
              RESONANCE
            </div>
            <div style={{ color: '#10b981', fontFamily: 'Orbitron, monospace', fontSize: 11, marginTop: 2 }}>
              {couplingHz}
              <span style={{ fontSize: 8, color: 'rgba(16,185,129,0.6)' }}> Hz</span>
            </div>
          </div>
          <div style={{ color: 'rgba(16,185,129,0.4)', fontFamily: 'monospace', fontSize: 8, letterSpacing: '0.08em' }}>
            MANIFOLD:{' '}
            <span style={{ color: '#10b981' }}>
              {phaseCoupling > 80 ? 'LOCKED' : phaseCoupling > 50 ? 'ACTIVE' : 'WEAK'}
            </span>
          </div>
        </div>
      </div>

      {/* Slider */}
      <div>
        <input
          type="range"
          min={0} max={100} step={1}
          value={phaseCoupling}
          onChange={e => setPhaseCoupling(Number(e.target.value))}
          className="quantum-slider w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
        <div className="flex justify-between mt-1">
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(16,185,129,0.3)' }}>DECOUPLED</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(16,185,129,0.3)' }}>MAX RESONANCE</span>
        </div>
      </div>
    </SectionCard>
  )
}

// ─── 5. EXOTIC PARAMETERS ────────────────────────────────────────────────────
function ExoticParameters() {
  const tachyonFrequency    = useDashboardStore(s => s.tachyonFrequency)
  const setTachyonFrequency = useDashboardStore(s => s.setTachyonFrequency)
  const darkMatterDensity   = useDashboardStore(s => s.darkMatterDensity)
  const setDarkMatterDensity = useDashboardStore(s => s.setDarkMatterDensity)
  const temporalDrift       = useDashboardStore(s => s.temporalDrift)
  const setTemporalDrift    = useDashboardStore(s => s.setTemporalDrift)
  const quantumLock         = useDashboardStore(s => s.quantumLock)
  const toggleQuantumLock   = useDashboardStore(s => s.toggleQuantumLock)
  const { soundEngine, ensureStarted } = useSound()

  const handleQuantumLock = useCallback(() => {
    toggleQuantumLock()
    ensureStarted().then(() => soundEngine.playButton('lock'))
  }, [toggleQuantumLock, ensureStarted, soundEngine])

  const driftColor = temporalDrift < 0 ? '#ef4444' : temporalDrift === 0 ? '#f59e0b' : '#f59e0b'
  const driftSign  = temporalDrift > 0 ? '+' : temporalDrift < 0 ? '' : '±'

  return (
    <SectionCard borderColor="rgba(245,158,11,0.3)" glowClass="">
      <SectionTitle glowClass="glow-amber" color="#f59e0b">
        EXOTIC FIELD CONTROLS
      </SectionTitle>

      {/* Quantum Lock Toggle */}
      <div className="flex justify-end mb-3">
        <motion.button
          onClick={handleQuantumLock}
          whileTap={{ scale: 0.94 }}
          className="flex items-center gap-2 rounded-sm px-3 py-1.5 font-orbitron"
          style={{
            background: quantumLock ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.05)',
            border: `1px solid ${quantumLock ? 'rgba(245,158,11,0.7)' : 'rgba(245,158,11,0.25)'}`,
            color: quantumLock ? '#f59e0b' : 'rgba(245,158,11,0.4)',
            fontSize: 9,
            letterSpacing: '0.15em',
            cursor: 'pointer',
            boxShadow: quantumLock ? '0 0 12px rgba(245,158,11,0.3)' : 'none',
            textShadow: quantumLock ? '0 0 8px #f59e0b' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          <span style={{ fontSize: 12 }}>{quantumLock ? '\uD83D\uDD12' : '\uD83D\uDD13'}</span>
          QUANTUM LOCK
        </motion.button>
      </div>

      {quantumLock && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="w-full text-center mb-3 py-1 rounded-sm font-mono"
          style={{
            border: '1px solid rgba(245,158,11,0.3)',
            background: 'rgba(245,158,11,0.05)',
            color: 'rgba(245,158,11,0.6)',
            fontSize: 8,
            letterSpacing: '0.2em',
          }}
        >
          ALL SLIDERS LOCKED — QUANTUM STATE PRESERVED
        </motion.div>
      )}

      {/* Tachyon Frequency */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1.5">
          <span style={{ color: 'rgba(0,245,255,0.5)', fontFamily: 'Orbitron, monospace', fontSize: 8, letterSpacing: '0.12em' }}>
            TACHYON FREQUENCY
          </span>
          <span className="glow-cyan font-orbitron" style={{ color: '#00f5ff', fontSize: 11 }}>
            {tachyonFrequency.toFixed(1)}
            <span style={{ fontSize: 8, color: 'rgba(0,245,255,0.6)' }}> Tv</span>
          </span>
        </div>
        <input
          type="range"
          min={0} max={10} step={0.1}
          value={tachyonFrequency}
          onChange={e => setTachyonFrequency(Number(e.target.value))}
          className="w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
        <div className="flex justify-between mt-0.5">
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(0,245,255,0.25)' }}>SUBLUMINAL</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(0,245,255,0.25)' }}>SUPERLUMINAL</span>
        </div>
      </div>

      {/* Dark Matter Density */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1.5">
          <span style={{ color: 'rgba(168,85,247,0.5)', fontFamily: 'Orbitron, monospace', fontSize: 8, letterSpacing: '0.12em' }}>
            DARK MATTER DENSITY
          </span>
          <span className="glow-neural font-orbitron" style={{ color: '#a855f7', fontSize: 11 }}>
            {darkMatterDensity.toFixed(1)}
            <span style={{ fontSize: 8, color: 'rgba(168,85,247,0.6)' }}> kg/m³</span>
          </span>
        </div>
        <input
          type="range"
          min={0} max={100} step={1}
          value={darkMatterDensity}
          onChange={e => setDarkMatterDensity(Number(e.target.value))}
          className="neural-slider w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
        <div className="flex justify-between mt-0.5">
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(168,85,247,0.25)' }}>VOID</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(168,85,247,0.25)' }}>DENSE</span>
        </div>
      </div>

      {/* Temporal Drift */}
      <div
        className="rounded-sm p-2"
        style={{
          background: temporalDrift < 0 ? 'rgba(239,68,68,0.06)' : 'rgba(245,158,11,0.05)',
          border: `1px solid ${temporalDrift < 0 ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.2)'}`,
        }}
      >
        <div className="flex justify-between items-center mb-1.5">
          <span style={{ color: `${driftColor}80`, fontFamily: 'Orbitron, monospace', fontSize: 8, letterSpacing: '0.12em' }}>
            TEMPORAL DRIFT
          </span>
          <motion.span
            key={temporalDrift.toFixed(1)}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="font-orbitron"
            style={{
              color: driftColor,
              fontSize: 11,
              textShadow: `0 0 8px ${driftColor}`,
            }}
          >
            {driftSign}{temporalDrift.toFixed(1)}
            <span style={{ fontSize: 8, color: `${driftColor}80` }}> τ</span>
          </motion.span>
        </div>
        <input
          type="range"
          min={-5} max={5} step={0.1}
          value={temporalDrift}
          onChange={e => setTemporalDrift(Number(e.target.value))}
          className="amber-slider w-full"
          disabled={quantumLock}
          style={{ opacity: quantumLock ? 0.35 : 1 }}
        />
        <div className="flex justify-between mt-0.5">
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: '#ef444460' }}>← PAST</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: 'rgba(245,158,11,0.3)' }}>SYNC</span>
          <span style={{ fontFamily: 'monospace', fontSize: 7, color: '#f59e0b60' }}>FUTURE →</span>
        </div>
        {temporalDrift < -2 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            style={{
              marginTop: 4,
              color: '#ef4444',
              fontFamily: 'Orbitron, monospace',
              fontSize: 7,
              letterSpacing: '0.15em',
              textAlign: 'center',
              textShadow: '0 0 6px #ef4444',
            }}
          >
            ⚠ CHRONOLOGICAL PARADOX THRESHOLD
          </motion.div>
        )}
      </div>
    </SectionCard>
  )
}

// ─── MAIN LEFT PANEL ─────────────────────────────────────────────────────────
export default function LeftPanel() {
  return (
    <div
      className="h-full overflow-y-auto flex flex-col"
      style={{
        padding: '10px 8px',
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(0,245,255,0.3) transparent',
      }}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div>
          <div className="font-orbitron glow-plasma" style={{ color: '#ff6b35', fontSize: 9, letterSpacing: '0.25em' }}>
            SYS-CTRL // PORT-SIDE
          </div>
          <div className="font-mono" style={{ color: 'rgba(255,107,53,0.4)', fontSize: 7, letterSpacing: '0.1em', marginTop: 1 }}>
            ENGINE ROOM — DECK 7
          </div>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <motion.div
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981',
              boxShadow: '0 0 6px #10b981' }}
          />
          <span style={{ fontFamily: 'monospace', fontSize: 6, color: 'rgba(16,185,129,0.5)', letterSpacing: '0.1em' }}>
            ONLINE
          </span>
        </div>
      </div>

      {/* Sections */}
      <ReactorControl />
      <ShieldMatrix />
      <QuantumSystems />
      <PhaseCoupling />
      <ExoticParameters />

      {/* Footer */}
      <div
        className="flex-shrink-0 mt-1 pt-2 font-mono text-center"
        style={{
          borderTop: '1px solid rgba(0,245,255,0.08)',
          color: 'rgba(0,245,255,0.2)',
          fontSize: 7,
          letterSpacing: '0.1em',
        }}
      >
        SUBSYS v4.7.2 — STARSHIP CLASS OMEGA
      </div>
    </div>
  )
}
