import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDashboardStore } from '../../store/dashboardStore'
import { useSound } from '../../hooks/useSound'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function secondsAgo(ts) {
  return Math.floor((Date.now() - ts) / 1000)
}

function formatSecondsAgo(ts) {
  const s = secondsAgo(ts)
  if (s < 60) return `T-${s}s`
  if (s < 3600) return `T-${Math.floor(s / 60)}m`
  return `T-${Math.floor(s / 3600)}h`
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

// ─── Section Header ────────────────────────────────────────────────────────────

function SectionHeader({ title, sub, colorClass = 'text-cyan-400', glowClass = 'glow-cyan', blinkCursor = false, rightSlot }) {
  return (
    <div className="flex items-center justify-between mb-2 flex-shrink-0">
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          className="w-1 h-3 rounded-sm flex-shrink-0"
          style={{
            background: colorClass.includes('purple') ? '#a855f7'
              : colorClass.includes('amber') ? '#f59e0b'
              : colorClass.includes('emerald') ? '#10b981'
              : '#00f5ff',
            boxShadow: `0 0 6px currentColor`,
          }}
        />
        <span className={`font-orbitron text-[9px] tracking-widest font-bold ${colorClass} ${glowClass} ${blinkCursor ? 'cursor-blink' : ''} truncate`}>
          {title}
        </span>
        {sub && (
          <span className="font-mono text-[8px] text-cyan-600/50 tracking-wider truncate hidden sm:block">
            // {sub}
          </span>
        )}
      </div>
      {rightSlot && <div className="flex-shrink-0 ml-2">{rightSlot}</div>}
    </div>
  )
}

// ─── 1. SYNAPTIC NODE MATRIX ──────────────────────────────────────────────────

function SynapticNodeMatrix() {
  const synapticNodes = useDashboardStore(s => s.synapticNodes)
  const quantumCoherence = useDashboardStore(s => s.quantumCoherence)
  const toggleSynapticNode = useDashboardStore(s => s.toggleSynapticNode)
  const { soundEngine, ensureStarted } = useSound()

  const [rippleId, setRippleId] = useState(null)

  const activeCount = synapticNodes.filter(n => n.engaged).length

  const handleNodeClick = useCallback((id) => {
    const node = synapticNodes.find(n => n.id === id)
    const willEngage = node ? !node.engaged : true
    toggleSynapticNode(id)
    setRippleId(id)
    setTimeout(() => setRippleId(null), 420)
    ensureStarted().then(() => soundEngine.playNodeToggle(willEngage))
  }, [toggleSynapticNode, synapticNodes, ensureStarted, soundEngine])

  return (
    <div
      className="panel box-glow-neural flex flex-col p-2.5 flex-shrink-0"
      style={{ borderColor: 'rgba(168,85,247,0.25)' }}
    >
      <SectionHeader
        title="SYNAPTIC ARRAY // CORTEX-Ω"
        colorClass="text-purple-400"
        glowClass="glow-neural"
        rightSlot={
          <span className="font-mono text-[8px] text-purple-400/80 tracking-wider">
            {activeCount}/20 ACTIVE
          </span>
        }
      />

      {/* 4×5 grid */}
      <div className="grid grid-cols-4 gap-1 mb-2">
        {synapticNodes.map((node) => (
          <NodeButton
            key={node.id}
            node={node}
            isRippling={rippleId === node.id}
            onClick={() => handleNodeClick(node.id)}
          />
        ))}
      </div>

      {/* Active count label */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-mono text-[8px] text-purple-500/60 tracking-widest">
          QUANTUM COHERENCE INDEX
        </span>
        <span className="font-mono text-[8px] text-purple-300/90">
          {Math.round(quantumCoherence)}%
        </span>
      </div>

      {/* Coherence bar */}
      <div
        className="w-full h-1.5 rounded-full overflow-hidden flex-shrink-0"
        style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)' }}
      >
        <motion.div
          className="h-full rounded-full"
          animate={{ width: `${clamp(quantumCoherence, 0, 100)}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{
            background: `linear-gradient(90deg, #7c3aed, #a855f7, #c084fc)`,
            boxShadow: '0 0 8px rgba(168,85,247,0.6)',
          }}
        />
      </div>

      {/* Node count visual dots */}
      <div className="flex gap-0.5 mt-1.5 flex-wrap">
        {synapticNodes.map((node) => (
          <div
            key={node.id}
            className="w-1 h-1 rounded-full transition-all duration-300"
            style={{
              background: node.engaged ? '#a855f7' : 'rgba(168,85,247,0.15)',
              boxShadow: node.engaged ? '0 0 4px #a855f7' : 'none',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function NodeButton({ node, isRippling, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 600, damping: 28 }}
      className="relative flex flex-col items-center justify-center rounded overflow-hidden cursor-pointer select-none"
      style={{
        height: 36,
        background: node.engaged
          ? 'rgba(168,85,247,0.25)'
          : 'rgba(168,85,247,0.04)',
        border: node.engaged
          ? '1px solid rgba(168,85,247,0.7)'
          : '1px solid rgba(168,85,247,0.15)',
        boxShadow: node.engaged
          ? '0 0 10px rgba(168,85,247,0.4), inset 0 0 8px rgba(168,85,247,0.15)'
          : 'none',
      }}
    >
      {/* Ripple burst */}
      <AnimatePresence>
        {isRippling && (
          <motion.span
            key="ripple"
            className="absolute inset-0 rounded pointer-events-none"
            initial={{ opacity: 0.7, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            style={{
              background: 'radial-gradient(circle, rgba(168,85,247,0.5) 0%, transparent 70%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Engaged pulse dot */}
      {node.engaged && (
        <motion.span
          className="absolute top-0.5 right-0.5 w-1 h-1 rounded-full"
          style={{ background: '#a855f7' }}
          animate={{ opacity: [1, 0.2, 1] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      <span
        className="font-mono leading-none truncate w-full text-center px-0.5"
        style={{
          fontSize: '5.5px',
          letterSpacing: '0.04em',
          color: node.engaged ? '#e9d5ff' : 'rgba(168,85,247,0.35)',
        }}
      >
        {node.label}
      </span>

      {node.engaged && (
        <span
          className="font-orbitron leading-none mt-0.5"
          style={{ fontSize: '5px', color: '#c084fc', letterSpacing: '0.06em' }}
        >
          ENGAGED
        </span>
      )}
    </motion.button>
  )
}

// ─── 2. NEURAL BANDWIDTH MONITOR ─────────────────────────────────────────────

function NeuralBandwidthMonitor() {
  const dataStreams = useDashboardStore(s => s.dataStreams)
  const neuralSyncRate = useDashboardStore(s => s.neuralSyncRate)
  const tickDataStreams = useDashboardStore(s => s.tickDataStreams)

  // Re-read from store on interval
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => {
      tickDataStreams()
      setTick(t => t + 1)
    }, 400)
    return () => clearInterval(id)
  }, [tickDataStreams])

  // Derived metrics from neuralSyncRate
  const peakBandwidth = ((neuralSyncRate / 100) * 847.3 + 52.4).toFixed(1)
  const latency = Math.round(120 - neuralSyncRate * 0.9)

  return (
    <div
      className="panel flex flex-col p-2.5 flex-shrink-0"
      style={{ borderColor: 'rgba(0,245,255,0.15)' }}
    >
      <SectionHeader
        title="NEURAL BANDWIDTH // DENDRITE-FEED"
        colorClass="text-cyan-400"
        glowClass="glow-cyan"
      />

      {/* Metrics row */}
      <div className="flex gap-3 mb-2.5">
        <div className="flex flex-col">
          <span className="font-mono text-[7px] text-cyan-600/60 tracking-widest">PEAK</span>
          <span className="font-orbitron text-[10px] text-cyan-300 glow-cyan tracking-wider">
            {peakBandwidth} <span className="text-[8px] text-cyan-500/70">Pb/s</span>
          </span>
        </div>
        <div className="w-px self-stretch" style={{ background: 'rgba(0,245,255,0.1)' }} />
        <div className="flex flex-col">
          <span className="font-mono text-[7px] text-cyan-600/60 tracking-widest">LATENCY</span>
          <span className="font-orbitron text-[10px] text-cyan-300 tracking-wider"
            style={{ color: latency < 50 ? '#10b981' : latency < 90 ? '#f59e0b' : '#ef4444' }}>
            {latency} <span className="text-[8px] opacity-70">ms</span>
          </span>
        </div>
        <div className="w-px self-stretch" style={{ background: 'rgba(0,245,255,0.1)' }} />
        <div className="flex flex-col">
          <span className="font-mono text-[7px] text-cyan-600/60 tracking-widest">SYNC</span>
          <span className="font-orbitron text-[10px] tracking-wider"
            style={{ color: neuralSyncRate > 60 ? '#10b981' : '#f59e0b' }}>
            {Math.round(neuralSyncRate)}%
          </span>
        </div>
      </div>

      {/* Vertical bar meters */}
      <div className="flex gap-1 items-end justify-between h-20">
        {dataStreams.map((stream) => {
          const lastVal = stream.values[stream.values.length - 1] ?? 0
          const pct = clamp(lastVal, 0, 100)
          return (
            <div key={stream.id} className="flex flex-col items-center gap-1 flex-1 h-full">
              {/* Bar track */}
              <div
                className="flex-1 w-full rounded-sm overflow-hidden flex flex-col justify-end relative"
                style={{
                  background: 'rgba(0,0,0,0.4)',
                  border: `1px solid ${stream.color}22`,
                  minWidth: 0,
                }}
              >
                {/* Tick marks */}
                {[25, 50, 75].map((mark) => (
                  <div
                    key={mark}
                    className="absolute w-full"
                    style={{
                      bottom: `${mark}%`,
                      height: 1,
                      background: `${stream.color}18`,
                    }}
                  />
                ))}

                {/* Fill bar */}
                <motion.div
                  className="w-full rounded-sm"
                  animate={{ height: `${pct}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  style={{
                    background: `linear-gradient(0deg, ${stream.color}cc, ${stream.color}66)`,
                    boxShadow: `0 0 6px ${stream.color}88`,
                    minHeight: 2,
                  }}
                />
              </div>

              {/* Label */}
              <span
                className="font-mono text-center leading-none"
                style={{
                  fontSize: '5.5px',
                  color: `${stream.color}99`,
                  letterSpacing: '0.02em',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={stream.label}
              >
                {stream.label.slice(0, 8)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── 3. SYSTEM ALERT LOG ─────────────────────────────────────────────────────

const ALERT_COLORS = {
  INFO: {
    badge: 'text-emerald-400',
    badgeBg: 'bg-emerald-500/10 border-emerald-500/40',
    border: '#10b981',
    row: 'border-emerald-600/30',
  },
  WARN: {
    badge: 'text-amber-400',
    badgeBg: 'bg-amber-500/10 border-amber-500/40',
    border: '#f59e0b',
    row: 'border-amber-600/30',
  },
  CRIT: {
    badge: 'text-red-400',
    badgeBg: 'bg-red-500/15 border-red-500/50',
    border: '#ef4444',
    row: 'border-red-600/40',
  },
}

function AlertRow({ alert, now }) {
  const c = ALERT_COLORS[alert.level] ?? ALERT_COLORS.INFO
  const isCrit = alert.level === 'CRIT'

  return (
    <motion.div
      initial={{ opacity: 0, x: 16, height: 0 }}
      animate={{ opacity: 1, x: 0, height: 'auto' }}
      exit={{ opacity: 0, x: -8, height: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`flex items-start gap-1.5 py-1.5 px-1.5 rounded-sm border-l-2 ${isCrit ? 'alert-flash' : ''}`}
      style={{
        borderLeftColor: c.border,
        background: isCrit ? 'rgba(239,68,68,0.04)' : 'transparent',
      }}
    >
      {/* Level badge */}
      <span
        className={`font-orbitron text-[7px] tracking-widest border rounded-sm px-1 py-0.5 flex-shrink-0 leading-none ${c.badge} ${c.badgeBg}`}
      >
        {alert.level}
      </span>

      {/* Message */}
      <span
        className="font-mono text-[8px] text-cyan-200/70 leading-tight flex-1 min-w-0"
        style={{ wordBreak: 'break-word' }}
      >
        {alert.msg}
      </span>

      {/* Timestamp */}
      <span className="font-mono text-[7px] text-cyan-600/50 flex-shrink-0 ml-1 whitespace-nowrap">
        {formatSecondsAgo(alert.ts)}
      </span>
    </motion.div>
  )
}

function SystemAlertLog() {
  const alerts = useDashboardStore(s => s.alerts)
  const pushAlert = useDashboardStore(s => s.pushAlert)
  const { soundEngine, ensureStarted } = useSound()

  // Force re-render every second so timestamps update
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Auto-scroll to top when new alerts arrive
  const listRef = useRef(null)
  const prevAlertCount = useRef(alerts.length)
  useEffect(() => {
    if (alerts.length !== prevAlertCount.current) {
      prevAlertCount.current = alerts.length
      if (listRef.current) {
        listRef.current.scrollTop = 0
      }
    }
  }, [alerts])

  const injectWarn = useCallback(() => {
    pushAlert('WARN', 'Anomalous quantum signature detected')
    ensureStarted().then(() => soundEngine.playAlert('WARN'))
  }, [pushAlert, ensureStarted, soundEngine])

  const injectCrit = useCallback(() => {
    pushAlert('CRIT', 'Hull integrity compromised at frame 7')
    ensureStarted().then(() => soundEngine.playAlert('CRIT'))
  }, [pushAlert, ensureStarted, soundEngine])

  const injectInfo = useCallback(() => {
    pushAlert('INFO', 'Neural matrix synchronization complete')
    ensureStarted().then(() => soundEngine.playAlert('INFO'))
  }, [pushAlert, ensureStarted, soundEngine])

  return (
    <div
      className="panel flex flex-col p-2.5 min-h-0 flex-1"
      style={{ borderColor: 'rgba(0,245,255,0.15)' }}
    >
      <SectionHeader
        title="ALERT LOG // SECTOR-FEED"
        colorClass="text-cyan-400"
        glowClass="glow-cyan"
        blinkCursor={true}
        rightSlot={
          <span className="font-mono text-[7px] text-cyan-600/50">
            {alerts.length} ENTRIES
          </span>
        }
      />

      {/* Scrolling alert list */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto min-h-0 flex flex-col gap-0.5 mb-2"
        style={{ scrollbarWidth: 'thin' }}
      >
        <AnimatePresence initial={false}>
          {alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} now={now} />
          ))}
        </AnimatePresence>

        {alerts.length === 0 && (
          <div className="flex items-center justify-center h-12">
            <span className="font-mono text-[8px] text-cyan-600/40 tracking-widest">
              NO ACTIVE ALERTS
            </span>
          </div>
        )}
      </div>

      {/* Inject buttons */}
      <div
        className="flex gap-1 flex-shrink-0 pt-2"
        style={{ borderTop: '1px solid rgba(0,245,255,0.08)' }}
      >
        <InjectButton label="INJECT WARN" onClick={injectWarn} color="amber" />
        <InjectButton label="INJECT CRIT" onClick={injectCrit} color="red" />
        <InjectButton label="INJECT INFO" onClick={injectInfo} color="green" />
      </div>
    </div>
  )
}

function InjectButton({ label, onClick, color }) {
  const styles = {
    amber: {
      base: 'border-amber-500/40 text-amber-500/80 hover:border-amber-400 hover:text-amber-300 hover:bg-amber-500/10',
    },
    red: {
      base: 'border-red-500/40 text-red-500/80 hover:border-red-400 hover:text-red-300 hover:bg-red-500/10',
    },
    green: {
      base: 'border-emerald-500/40 text-emerald-500/80 hover:border-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10',
    },
  }
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.92, y: 1 }}
      whileHover={{ scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`flex-1 border rounded font-orbitron text-[7px] tracking-widest py-1 px-1
        transition-all duration-150 cursor-pointer select-none ${styles[color].base}`}
    >
      {label}
    </motion.button>
  )
}

// ─── 4. COMM ARRAY STATUS ─────────────────────────────────────────────────────

function useCommAnimation() {
  const [dots, setDots] = useState('.')
  const [barPhase, setBarPhase] = useState(0)

  useEffect(() => {
    const dotId = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 500)
    const barId = setInterval(() => setBarPhase(p => (p + 1) % 20), 300)
    return () => { clearInterval(dotId); clearInterval(barId) }
  }, [])

  return { dots, barPhase }
}

function CommBar({ pct, color, animated = false, barPhase = 0, totalBlocks = 10 }) {
  const filledCount = Math.round((pct / 100) * totalBlocks)

  return (
    <div className="flex gap-px">
      {Array.from({ length: totalBlocks }).map((_, i) => {
        const filled = i < filledCount
        // Subtle shimmer: the "brightest" block cycles forward if animated
        const isScan = animated && (i === barPhase % totalBlocks)

        return (
          <motion.span
            key={i}
            className="font-mono text-[10px] leading-none"
            animate={filled && !animated ? {} : {}}
            style={{
              color: filled
                ? isScan
                  ? '#ffffff'
                  : color
                : 'rgba(255,255,255,0.08)',
              textShadow: filled ? `0 0 4px ${color}` : 'none',
              transition: 'color 0.2s',
            }}
          >
            {filled ? '█' : '░'}
          </motion.span>
        )
      })}
    </div>
  )
}

function CommChannel({ label, status, pct, color, combatMode, animated = false, scanning = false, dots = '.', barPhase = 0 }) {
  const statusColors = {
    LOCKED: 'text-emerald-400',
    ACTIVE: 'text-cyan-400',
    SEARCHING: 'text-amber-400',
    ENCRYPTED: 'text-amber-300',
    STANDBY: 'text-purple-400',
  }

  const displayStatus = combatMode ? 'ENCRYPTED' : status
  const displayPct = combatMode ? pct : (scanning ? 0 : pct)
  const displayColor = combatMode ? '#f59e0b' : color

  return (
    <div className="flex items-center gap-1.5 py-0.5">
      {/* Channel label */}
      <span className="font-mono text-[7px] text-cyan-600/60 tracking-wider flex-shrink-0 w-[68px]">
        {label}
      </span>

      {/* Status badge */}
      <span
        className={`font-orbitron text-[7px] tracking-widest flex-shrink-0 w-[52px] ${combatMode ? 'text-amber-300' : statusColors[status] ?? 'text-cyan-400'}`}
        style={combatMode ? { textShadow: '0 0 6px #f59e0b' } : {}}
      >
        {combatMode && (
          <motion.span
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 0.7, repeat: Infinity }}
          >
            ENCRYPTED
          </motion.span>
        )}
        {!combatMode && (
          <>
            {status}
            {scanning && <span className="text-amber-400">{dots}</span>}
          </>
        )}
      </span>

      {/* Bar */}
      <CommBar
        pct={combatMode ? pct : (scanning ? 0 : pct)}
        color={displayColor}
        animated={!combatMode && !scanning && animated}
        barPhase={barPhase}
      />

      {/* Percent */}
      <span
        className="font-mono text-[7px] ml-1 flex-shrink-0 w-6 text-right"
        style={{ color: displayColor, opacity: 0.8 }}
      >
        {combatMode ? `${pct}%` : (scanning ? '0%' : `${pct}%`)}
      </span>
    </div>
  )
}

function CommArrayStatus() {
  const combatMode = useDashboardStore(s => s.combatMode)
  const { dots, barPhase } = useCommAnimation()

  return (
    <div
      className="panel flex flex-col p-2.5 flex-shrink-0"
      style={{ borderColor: 'rgba(0,245,255,0.12)' }}
    >
      <SectionHeader
        title="COMM ARRAY // FREQ-BAND"
        colorClass="text-cyan-400"
        glowClass="glow-cyan"
        rightSlot={
          combatMode ? (
            <motion.span
              className="font-orbitron text-[7px] text-amber-400 tracking-widest"
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              style={{ textShadow: '0 0 6px #f59e0b' }}
            >
              ENC-MODE
            </motion.span>
          ) : (
            <span className="font-mono text-[7px] text-emerald-500/70 tracking-wider">
              3CH ONLINE
            </span>
          )
        }
      />

      <div className="flex flex-col gap-0.5">
        <CommChannel
          label="SUBSPACE-PRIM"
          status="LOCKED"
          pct={82}
          color="#10b981"
          combatMode={combatMode}
          animated={true}
          barPhase={barPhase}
        />
        <CommChannel
          label="QUANTUM-RELAY"
          status="ACTIVE"
          pct={61}
          color="#00f5ff"
          combatMode={combatMode}
          animated={true}
          barPhase={(barPhase + 3) % 20}
        />
        <CommChannel
          label="VOID-CHANNEL"
          status="SEARCHING"
          pct={0}
          color="#f59e0b"
          combatMode={combatMode}
          scanning={true}
          dots={dots}
        />
      </div>

      {/* Frequency readout */}
      <div
        className="mt-2 pt-1.5 flex items-center justify-between"
        style={{ borderTop: '1px solid rgba(0,245,255,0.07)' }}
      >
        <span className="font-mono text-[7px] text-cyan-700/60 tracking-widest">
          CARRIER FREQ
        </span>
        <motion.span
          className="font-mono text-[8px] text-cyan-400/70"
          animate={{ opacity: combatMode ? [0.7, 1, 0.7] : 0.7 }}
          transition={{ duration: 0.5, repeat: combatMode ? Infinity : 0 }}
        >
          {combatMode ? '∞ HOPPING' : '14.7 GHz // SUBSPACE-Ω'}
        </motion.span>
      </div>
    </div>
  )
}

// ─── Root: RightPanel ─────────────────────────────────────────────────────────

export default function RightPanel() {
  return (
    <div
      className="flex flex-col h-full overflow-hidden"
      style={{
        background: 'var(--color-bg-panel)',
        borderLeft: '1px solid rgba(0,245,255,0.12)',
        gap: 0,
      }}
    >
      {/* Corner accent top-right */}
      <div
        className="absolute top-0 right-0 w-3 h-3 pointer-events-none"
        style={{ borderTop: '1px solid #00f5ff', borderRight: '1px solid #00f5ff' }}
      />

      {/* Subtle scanline on left edge */}
      <div
        className="absolute top-0 bottom-0 left-0 w-px pointer-events-none"
        style={{ background: 'linear-gradient(180deg, transparent 0%, rgba(168,85,247,0.25) 40%, rgba(0,245,255,0.15) 70%, transparent 100%)' }}
      />

      {/* Stack of sections with internal padding */}
      <div className="flex flex-col h-full overflow-hidden gap-px" style={{ background: 'rgba(0,245,255,0.04)' }}>

        {/* 1. Synaptic Node Matrix */}
        <div className="p-2 pb-0 flex-shrink-0">
          <SynapticNodeMatrix />
        </div>

        {/* 2. Neural Bandwidth Monitor */}
        <div className="p-2 pb-0 flex-shrink-0">
          <NeuralBandwidthMonitor />
        </div>

        {/* 3. Alert Log — takes all remaining space */}
        <div className="p-2 pb-0 flex-1 min-h-0 flex flex-col">
          <SystemAlertLog />
        </div>

        {/* 4. Comm Array — pinned to bottom */}
        <div className="p-2 flex-shrink-0">
          <CommArrayStatus />
        </div>
      </div>
    </div>
  )
}
