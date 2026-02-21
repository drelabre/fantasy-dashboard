import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDashboardStore } from '../../store/dashboardStore'
import { useSound } from '../../hooks/useSound'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getStardate() {
  const now = new Date()
  const year = now.getUTCFullYear()
  const start = new Date(Date.UTC(year, 0, 0))
  const diff = now - start
  const oneDay = 1000 * 60 * 60 * 24
  const dayOfYear = Math.floor(diff / oneDay)
  const fracDay = (now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()) / 86400
  // TNG-style stardate: (year - 2323) * 1000 + dayOfYear + fracDay
  const stardate = ((year - 2323) * 1000 + dayOfYear + fracDay).toFixed(1)
  return stardate
}

function getUtcTime() {
  const now = new Date()
  const h = String(now.getUTCHours()).padStart(2, '0')
  const m = String(now.getUTCMinutes()).padStart(2, '0')
  const s = String(now.getUTCSeconds()).padStart(2, '0')
  const ds = Math.floor(now.getUTCMilliseconds() / 100)
  return `${h}:${m}:${s}.${ds}`
}

function statusColor(value) {
  if (value >= 70) return { text: 'text-emerald-400', glow: 'glow-quantum', border: 'border-emerald-500/40', bg: 'bg-emerald-500/10' }
  if (value >= 40) return { text: 'text-amber-400', glow: 'glow-amber', border: 'border-amber-500/40', bg: 'bg-amber-500/10' }
  return { text: 'text-red-400', glow: '', border: 'border-red-500/40', bg: 'bg-red-500/10' }
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatusChip({ label, value }) {
  const colors = statusColor(value)
  return (
    <div className={`flex flex-col items-center px-2 py-1 border rounded ${colors.border} ${colors.bg}`}
      style={{ minWidth: 62 }}>
      <span className="text-[8px] font-orbitron text-cyan-500/70 tracking-widest leading-none mb-0.5">
        {label}
      </span>
      <span className={`text-xs font-orbitron font-bold ${colors.text} ${colors.glow} leading-none`}>
        {value}%
      </span>
    </div>
  )
}

function ActionButton({ label, active, onClick, variant = 'cyan', pulse = false }) {
  const variants = {
    cyan: {
      base: 'border-cyan-500/50 text-cyan-400 hover:border-cyan-400 hover:text-cyan-200',
      active: 'border-cyan-400 text-cyan-100 bg-cyan-500/20',
      glow: 'box-glow-cyan',
      glowText: 'glow-cyan',
    },
    neural: {
      base: 'border-purple-500/50 text-purple-400 hover:border-purple-400 hover:text-purple-200',
      active: 'border-purple-400 text-purple-100 bg-purple-500/20',
      glow: 'box-glow-neural',
      glowText: 'glow-neural',
    },
    amber: {
      base: 'border-amber-500/50 text-amber-400 hover:border-amber-400 hover:text-amber-200',
      active: 'border-amber-400 text-amber-100 bg-amber-500/20',
      glow: 'box-glow-plasma',
      glowText: 'glow-amber',
    },
    red: {
      base: 'border-red-500/60 text-red-400 hover:border-red-400 hover:text-red-200',
      active: 'border-red-400 text-red-100 bg-red-500/25',
      glow: 'box-glow-alert',
      glowText: '',
    },
  }

  const v = variants[variant]
  const isActive = active

  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.92, y: 1 }}
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`
        relative px-2.5 py-1.5 border rounded font-orbitron text-[9px] tracking-widest
        transition-all duration-200 cursor-pointer select-none
        ${isActive ? `${v.active} ${v.glow}` : v.base}
        ${pulse && isActive ? 'alert-flash' : ''}
      `}
    >
      {/* Active indicator pip */}
      {isActive && (
        <motion.span
          className="absolute top-0.5 right-0.5 w-1 h-1 rounded-full"
          style={{ backgroundColor: variant === 'red' ? '#ef4444' : variant === 'amber' ? '#f59e0b' : variant === 'neural' ? '#a855f7' : '#00f5ff' }}
          animate={{ opacity: [1, 0.2, 1] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <span className={isActive ? v.glowText : ''}>{label}</span>
    </motion.button>
  )
}

function ThreatDisplay({ level }) {
  const colors = ['text-emerald-400', 'text-emerald-400', 'text-amber-400', 'text-amber-400', 'text-red-400', 'text-red-400']
  const labels = ['NOMINAL', 'ELEVATED', 'GUARDED', 'HIGH', 'SEVERE', 'CRITICAL']
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[8px] font-orbitron text-cyan-500/60 tracking-widest">THREAT</span>
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-3 rounded-sm transition-all duration-500 ${
              i < level
                ? i < 2 ? 'bg-emerald-400' : i < 4 ? 'bg-amber-400' : 'bg-red-500'
                : 'bg-cyan-900/50'
            }`}
            style={i < level ? { boxShadow: `0 0 4px currentColor` } : {}}
          />
        ))}
      </div>
      <span className={`text-[8px] font-orbitron ${colors[level]} tracking-wider`}>
        {labels[level]}
      </span>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function TopBar() {
  const {
    reactorOutput,
    shieldIntegrity,
    quantumCoherence,
    combatMode,
    cloakActive,
    warpEnabled,
    warpCharge,
    emergencyProtocol,
    sectorDesignation,
    sectorThreatLevel,
    toggleCombatMode,
    toggleCloak,
    toggleWarp,
    triggerEmergencyProtocol,
  } = useDashboardStore()

  const { soundEngine, ensureStarted } = useSound()

  const [utcTime, setUtcTime] = useState(getUtcTime())
  const [stardate, setStardate] = useState(getStardate())
  const [alertBlink, setAlertBlink] = useState(true)

  const handleCombat = useCallback(() => {
    toggleCombatMode()
    ensureStarted().then(() => soundEngine.playButton('combat'))
  }, [toggleCombatMode, ensureStarted, soundEngine])

  const handleCloak = useCallback(() => {
    toggleCloak()
    ensureStarted().then(() => soundEngine.playButton('cloak'))
  }, [toggleCloak, ensureStarted, soundEngine])

  const handleWarp = useCallback(() => {
    toggleWarp()
    ensureStarted().then(() => soundEngine.playButton('warp'))
  }, [toggleWarp, ensureStarted, soundEngine])

  const handleEmergency = useCallback(() => {
    triggerEmergencyProtocol()
    ensureStarted().then(() => soundEngine.playButton('emergency'))
  }, [triggerEmergencyProtocol, ensureStarted, soundEngine])

  // Clock tick — 100ms for smooth decisecond display
  useEffect(() => {
    const id = setInterval(() => {
      setUtcTime(getUtcTime())
      setStardate(getStardate())
    }, 100)
    return () => clearInterval(id)
  }, [])

  // Alert blink toggle
  useEffect(() => {
    const id = setInterval(() => setAlertBlink(b => !b), 600)
    return () => clearInterval(id)
  }, [])

  const alertActive = combatMode || emergencyProtocol

  return (
    <div
      className="relative flex items-stretch w-full box-glow-cyan"
      style={{
        height: 64,
        background: '#040d14',
        borderBottom: '1px solid rgba(0,245,255,0.18)',
        flexShrink: 0,
        zIndex: 100,
      }}
    >
      {/* Subtle scanline stripe at bottom edge */}
      <div className="absolute bottom-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.4), transparent)' }} />

      {/* Corner accent — top-left */}
      <div className="absolute top-0 left-0 w-3 h-3"
        style={{ borderTop: '1px solid #00f5ff', borderLeft: '1px solid #00f5ff' }} />
      {/* Corner accent — top-right */}
      <div className="absolute top-0 right-0 w-3 h-3"
        style={{ borderTop: '1px solid #00f5ff', borderRight: '1px solid #00f5ff' }} />

      {/* ── LEFT: Title Block ──────────────────────────────────────────── */}
      <div className="flex flex-col justify-center pl-5 pr-6" style={{ minWidth: 260 }}>
        <div className="flex items-baseline gap-2">
          <span
            className="font-orbitron font-black text-cyan-300 glow-cyan tracking-widest leading-none"
            style={{ fontSize: 17, letterSpacing: '0.18em' }}
          >
            NEXUS
          </span>
          <span
            className="font-orbitron font-bold text-cyan-500/80 tracking-widest leading-none"
            style={{ fontSize: 17, letterSpacing: '0.14em' }}
          >
            COMMAND
          </span>
        </div>
        <div className="flex items-center gap-1.5 mt-1">
          <div className="w-1 h-1 rounded-full bg-cyan-400"
            style={{ boxShadow: '0 0 6px #00f5ff', animation: 'nodePulse 2s ease-in-out infinite' }} />
          <span className="font-mono text-[9px] text-cyan-500/60 tracking-widest">
            SECTOR {sectorDesignation} // COMMAND INTERFACE v4.2.1
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px self-stretch my-2" style={{ background: 'rgba(0,245,255,0.12)' }} />

      {/* ── CENTER: Sector + Clock + Warp Charge ──────────────────────── */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 gap-1">

        {/* Sector designation + alert */}
        <div className="flex items-center gap-3">
          <AnimatePresence>
            {alertActive && alertBlink && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="font-orbitron text-[9px] text-red-400 tracking-widest"
                style={{ textShadow: '0 0 8px #ef4444' }}
              >
                [ALERT]
              </motion.span>
            )}
          </AnimatePresence>

          <motion.span
            className="font-orbitron font-black tracking-widest"
            style={{ fontSize: 15 }}
            animate={alertActive
              ? { color: ['#ef4444', '#ff8888', '#ef4444'], textShadow: ['0 0 10px #ef4444, 0 0 20px #ef4444', '0 0 16px #ff4444, 0 0 32px #ff4444', '0 0 10px #ef4444, 0 0 20px #ef4444'] }
              : { color: '#00f5ff', textShadow: '0 0 10px #00f5ff, 0 0 20px #00f5ff' }
            }
            transition={alertActive ? { duration: 0.6, repeat: Infinity } : { duration: 0.4 }}
          >
            SECTOR {sectorDesignation}
          </motion.span>

          <ThreatDisplay level={sectorThreatLevel} />
        </div>

        {/* Stardate + UTC clock */}
        <div className="flex items-center gap-1">
          <span className="font-mono text-[9px] text-cyan-600/70 tracking-widest">STARDATE</span>
          <span className="font-mono text-[10px] text-cyan-300/90 tracking-wider glow-cyan">{stardate}</span>
          <span className="font-mono text-[9px] text-cyan-600/50 mx-1">//</span>
          <span
            className="font-mono text-[10px] text-cyan-200 tracking-widest cursor-blink"
            style={{ textShadow: '0 0 8px rgba(0,245,255,0.6)' }}
          >
            {utcTime} UTC
          </span>
        </div>

        {/* Warp charge bar */}
        <div className="flex items-center gap-2 w-full max-w-xs">
          <span className="font-orbitron text-[8px] text-cyan-500/60 tracking-widest whitespace-nowrap">
            WARP CHARGE
          </span>
          <div
            className="flex-1 h-1.5 rounded-full overflow-hidden"
            style={{ background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.15)' }}
          >
            <motion.div
              className="h-full rounded-full"
              animate={{ width: `${warpCharge}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              style={{
                background: warpEnabled
                  ? 'linear-gradient(90deg, #00f5ff, #60efff)'
                  : 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                boxShadow: warpEnabled
                  ? '0 0 6px #00f5ff'
                  : '0 0 6px #f59e0b',
              }}
            />
          </div>
          <span
            className="font-mono text-[9px] tracking-wider"
            style={{ color: warpEnabled ? '#00f5ff' : '#f59e0b', minWidth: 28, textAlign: 'right' }}
          >
            {Math.round(warpCharge)}%
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px self-stretch my-2" style={{ background: 'rgba(0,245,255,0.12)' }} />

      {/* ── RIGHT: Status Chips + Action Buttons ──────────────────────── */}
      <div className="flex items-center gap-3 pr-5 pl-4">

        {/* Status chips */}
        <div className="flex gap-1.5">
          <StatusChip label="REACTOR" value={Math.round(reactorOutput)} />
          <StatusChip label="SHIELD" value={Math.round(shieldIntegrity)} />
          <StatusChip label="COHERENCE" value={Math.round(quantumCoherence)} />
        </div>

        {/* Vertical divider */}
        <div className="w-px self-stretch my-1" style={{ background: 'rgba(0,245,255,0.12)' }} />

        {/* Action buttons */}
        <div className="flex gap-1.5">
          <ActionButton
            label="COMBAT MODE"
            active={combatMode}
            onClick={handleCombat}
            variant="red"
            pulse={false}
          />
          <ActionButton
            label="CLOAK"
            active={cloakActive}
            onClick={handleCloak}
            variant="neural"
          />
          <ActionButton
            label="WARP DRIVE"
            active={warpEnabled}
            onClick={handleWarp}
            variant="amber"
          />
          {/* Emergency button — persistent pulse when active */}
          <motion.button
            onClick={handleEmergency}
            whileTap={{ scale: 0.90, y: 1 }}
            whileHover={{ scale: 1.04 }}
            transition={{ type: 'spring', stiffness: 500, damping: 28 }}
            className={`
              relative px-2.5 py-1.5 border rounded font-orbitron text-[9px] tracking-widest
              cursor-pointer select-none transition-colors duration-200
              ${emergencyProtocol
                ? 'border-red-400 text-red-100 bg-red-500/20 box-glow-alert'
                : 'border-red-600/60 text-red-500 hover:border-red-500 hover:text-red-300'
              }
            `}
          >
            {/* Pulsing ring when active */}
            {emergencyProtocol && (
              <motion.span
                className="absolute inset-0 rounded border border-red-400"
                animate={{ scale: [1, 1.15, 1], opacity: [0.8, 0, 0.8] }}
                transition={{ duration: 0.7, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
            <span style={emergencyProtocol ? { textShadow: '0 0 10px #ef4444, 0 0 20px #ef4444' } : {}}>
              EMERGENCY
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  )
}
