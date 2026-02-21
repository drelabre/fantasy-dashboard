import { create } from 'zustand'

export const useDashboardStore = create((set, get) => ({
  // === CORE SYSTEMS ===
  reactorOutput: 78,          // 0-100 — drives plasma conduit & center glow
  shieldIntegrity: 92,        // 0-100 — drives shield arc display
  quantumCoherence: 64,       // 0-100 — drives neural matrix density
  neuralSyncRate: 45,         // 0-100 — drives node pulse speed
  tachyonFrequency: 3.7,      // 0-10 — drives color shifts across panels
  temporalDrift: 0.0,         // -5 to 5 — drives clock skew display
  darkMatterDensity: 55,      // 0-100 — drives background particle density
  phaseCoupling: 70,          // 0-100 — how much systems affect each other

  // === SYSTEM MODES ===
  combatMode: false,
  cloakActive: false,
  warpCharge: 0,              // 0-100 accumulates over time if warpEnabled
  warpEnabled: false,
  emergencyProtocol: false,
  quantumLock: false,

  // === SECTOR DATA ===
  sectorThreatLevel: 2,       // 0-5
  anomalyCount: 3,
  activeProbes: 7,
  sectorDesignation: 'OMEGA-7',

  // === HEX GRID STATE ===
  hexStates: Array(42).fill(null).map((_, i) => ({
    id: i,
    active: Math.random() > 0.6,
    intensity: Math.random(),
    type: ['RELAY', 'SENSOR', 'SHIELD', 'WEAPON', 'POWER', 'COMM'][Math.floor(Math.random() * 6)],
  })),

  // === SYNAPTIC BUTTONS ===
  synapticNodes: Array(20).fill(null).map((_, i) => ({
    id: i,
    engaged: Math.random() > 0.7,
    label: [
      'AXON-PRIME', 'DENDRITE-X', 'SYNAPSE-7', 'NEURAL-LOCK',
      'CORTEX-BIND', 'MEMORY-FLUX', 'SIGNAL-AMP', 'PULSE-MOD',
      'BRIDGE-9', 'ECHO-LAYER', 'SHADOW-NET', 'DARK-RELAY',
      'PHASE-GATE', 'VOID-SYNC', 'CHRONO-MAP', 'RIFT-ANCHOR',
      'PLASMA-SRC', 'FUSION-TAP', 'CORE-LINK', 'OMEGA-NODE',
    ][i],
  })),

  // === ALERT LOG ===
  alerts: [
    { id: 1, level: 'WARN', msg: 'Tachyon variance detected in sector grid', ts: Date.now() - 12000 },
    { id: 2, level: 'INFO', msg: 'Neural matrix recalibration complete', ts: Date.now() - 8000 },
    { id: 3, level: 'CRIT', msg: 'Dark matter fluctuation — conduit stress elevated', ts: Date.now() - 4000 },
    { id: 4, level: 'INFO', msg: 'Phase coupling stabilized at nominal range', ts: Date.now() - 1000 },
  ],

  // === DATA STREAMS ===
  dataStreams: Array(6).fill(null).map((_, i) => ({
    id: i,
    label: ['QUANTUM-FLUX', 'NEURAL-FEED', 'SECTOR-SCAN', 'CHRONO-SYNC', 'VOID-TRACE', 'PLASMA-OUT'][i],
    values: Array(20).fill(0).map(() => Math.random() * 100),
    color: ['#00f5ff', '#a855f7', '#10b981', '#f59e0b', '#ff6b35', '#ef4444'][i],
  })),

  // === ACTIONS ===
  setReactorOutput: (val) => set((s) => {
    const coupled = s.phaseCoupling / 100
    return {
      reactorOutput: val,
      shieldIntegrity: Math.min(100, Math.max(0, s.shieldIntegrity + (val - s.reactorOutput) * coupled * 0.3)),
      warpCharge: s.warpEnabled ? Math.min(100, s.warpCharge + (val - s.reactorOutput) * 0.5) : s.warpCharge,
    }
  }),

  setShieldIntegrity: (val) => set({ shieldIntegrity: val }),

  setQuantumCoherence: (val) => set((s) => ({
    quantumCoherence: val,
    neuralSyncRate: Math.min(100, Math.max(0, s.neuralSyncRate + (val - s.quantumCoherence) * 0.2)),
  })),

  setNeuralSyncRate: (val) => set({ neuralSyncRate: val }),

  setTachyonFrequency: (val) => set({ tachyonFrequency: val }),

  setTemporalDrift: (val) => set({ temporalDrift: val }),

  setDarkMatterDensity: (val) => set((s) => ({
    darkMatterDensity: val,
    anomalyCount: Math.round(val / 20),
  })),

  setPhaseCoupling: (val) => set({ phaseCoupling: val }),

  toggleCombatMode: () => set((s) => ({
    combatMode: !s.combatMode,
    sectorThreatLevel: !s.combatMode ? Math.min(5, s.sectorThreatLevel + 2) : Math.max(0, s.sectorThreatLevel - 1),
    reactorOutput: !s.combatMode ? Math.min(100, s.reactorOutput + 15) : s.reactorOutput,
    emergencyProtocol: false,
  })),

  toggleCloak: () => set((s) => ({
    cloakActive: !s.cloakActive,
    reactorOutput: !s.cloakActive ? Math.max(0, s.reactorOutput - 20) : s.reactorOutput,
    shieldIntegrity: !s.cloakActive ? Math.max(0, s.shieldIntegrity - 15) : s.shieldIntegrity,
  })),

  toggleWarp: () => set((s) => ({
    warpEnabled: !s.warpEnabled,
    warpCharge: !s.warpEnabled ? s.warpCharge : 0,
  })),

  triggerEmergencyProtocol: () => set((s) => ({
    emergencyProtocol: !s.emergencyProtocol,
    shieldIntegrity: !s.emergencyProtocol ? 100 : s.shieldIntegrity,
    reactorOutput: !s.emergencyProtocol ? 100 : s.reactorOutput,
    combatMode: !s.emergencyProtocol,
  })),

  toggleQuantumLock: () => set((s) => ({ quantumLock: !s.quantumLock })),

  toggleHex: (id) => set((s) => ({
    hexStates: s.hexStates.map((h) =>
      h.id === id ? { ...h, active: !h.active, intensity: Math.random() } : h
    ),
    activeProbes: s.hexStates.filter(h => h.active).length,
  })),

  toggleSynapticNode: (id) => set((s) => ({
    synapticNodes: s.synapticNodes.map((n) =>
      n.id === id ? { ...n, engaged: !n.engaged } : n
    ),
    quantumCoherence: Math.min(100, Math.max(0,
      s.quantumCoherence + (s.synapticNodes[id]?.engaged ? -5 : 5)
    )),
  })),

  pushAlert: (level, msg) => set((s) => ({
    alerts: [
      { id: Date.now(), level, msg, ts: Date.now() },
      ...s.alerts.slice(0, 9),
    ],
  })),

  tickDataStreams: () => set((s) => ({
    dataStreams: s.dataStreams.map((stream) => ({
      ...stream,
      values: [...stream.values.slice(1), Math.random() * 100],
    })),
  })),

  setWarpCharge: (val) => set({ warpCharge: val }),
  setSectorThreatLevel: (val) => set({ sectorThreatLevel: val }),
}))
