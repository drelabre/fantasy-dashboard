import * as Tone from 'tone'
import { useDashboardStore } from '../store/dashboardStore'

// Hex type → semitone note mapping for PluckSynth
const HEX_NOTES = {
  RELAY:  'C4',
  SENSOR: 'E4',
  SHIELD: 'G4',
  WEAPON: 'A4',
  POWER:  'D4',
  COMM:   'F4',
}

class SoundEngine {
  constructor() {
    this.started = false
    this._storeUnsub = null

    // Instrument instances (null until start())
    this.reactorOsc    = null
    this.reactorFilter = null
    this.reverb        = null
    this.alertSynth    = null
    this.clickSynth    = null
    this.warpSynth     = null
    this.hexSynth      = null
    this.combatSeq     = null
    this.combatSynth   = null
  }

  async start() {
    if (this.started) return
    await Tone.start()
    this.started = true

    // ── Shared reverb ─────────────────────────────────────────────────
    this.reverb = new Tone.Reverb({ decay: 1.5, wet: 0.35 }).toDestination()

    // ── Reactor hum — continuous sawtooth filtered ────────────────────
    this.reactorFilter = new Tone.Filter(400, 'lowpass').connect(this.reverb)
    this.reactorOsc = new Tone.Oscillator({
      type: 'sawtooth',
      frequency: 80,
      volume: -28,
    }).connect(this.reactorFilter)
    this.reactorOsc.start()

    // ── Alert synth (FMSynth) ─────────────────────────────────────────
    this.alertSynth = new Tone.FMSynth({
      harmonicity: 3,
      modulationIndex: 10,
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.1, release: 0.5 },
      volume: -12,
    }).toDestination()

    // ── Click synth (MetalSynth) ──────────────────────────────────────
    this.clickSynth = new Tone.MetalSynth({
      frequency: 400,
      envelope: { attack: 0.001, decay: 0.05, release: 0.1 },
      harmonicity: 5.1,
      modulationIndex: 32,
      resonance: 4000,
      octaves: 1.5,
      volume: -16,
    }).toDestination()

    // ── Warp synth (rising pitch) ─────────────────────────────────────
    this.warpSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.5, decay: 0.2, sustain: 0.8, release: 1.5 },
      volume: -20,
    }).connect(this.reverb)

    // ── Hex pluck synth ───────────────────────────────────────────────
    this.hexSynth = new Tone.PluckSynth({
      attackNoise: 1,
      dampening: 4000,
      resonance: 0.98,
      volume: -14,
    }).toDestination()

    // ── Combat alarm synth + sequence ─────────────────────────────────
    this.combatSynth = new Tone.FMSynth({
      harmonicity: 1,
      modulationIndex: 8,
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.3 },
      volume: -14,
    }).toDestination()

    this.combatSeq = new Tone.Sequence(
      (time, note) => {
        this.combatSynth.triggerAttackRelease(note, '8n', time)
      },
      ['A3', 'C4', 'E4', null],
      '4n'
    )

    // ── Subscribe to store changes ─────────────────────────────────────
    this._storeUnsub = useDashboardStore.subscribe((state, prev) => {
      if (state.reactorOutput !== prev.reactorOutput) {
        this.setReactorPitch(state.reactorOutput)
      }
      if (state.warpCharge !== prev.warpCharge && state.warpEnabled) {
        this.setWarpCharge(state.warpCharge)
      }
      if (state.combatMode !== prev.combatMode) {
        this.playCombatToggle(state.combatMode)
      }
    })

    // Seed initial pitch
    const { reactorOutput } = useDashboardStore.getState()
    this.setReactorPitch(reactorOutput)
  }

  // ── Reactor hum pitch ────────────────────────────────────────────────
  setReactorPitch(val) {
    if (!this.reactorOsc) return
    const freq = 60 + val * 2
    this.reactorOsc.frequency.rampTo(freq, 0.4)
    // Also adjust volume — quieter when low
    this.reactorOsc.volume.rampTo(-40 + val * 0.15, 0.4)
  }

  // ── Button clicks ────────────────────────────────────────────────────
  playButton(variant) {
    if (!this.started) return
    switch (variant) {
      case 'click':
        this.clickSynth.triggerAttackRelease('16n')
        break
      case 'combat':
        this.alertSynth.triggerAttackRelease('D3', '8n')
        break
      case 'cloak':
        // Phase-down sweep
        this.warpSynth.triggerAttackRelease('C5', '0.5')
        this.warpSynth.frequency.rampTo(100, 0.6)
        break
      case 'emergency':
        this.alertSynth.triggerAttackRelease('A2', '4n')
        setTimeout(() => this.alertSynth.triggerAttackRelease('D2', '4n'), 250)
        setTimeout(() => this.alertSynth.triggerAttackRelease('A1', '4n'), 500)
        break
      case 'warp':
        this.warpSynth.triggerAttackRelease('G3', '1n')
        this.warpSynth.frequency.rampTo(800, 1.0)
        break
      case 'lock':
        this.clickSynth.triggerAttackRelease('8n')
        setTimeout(() => this.clickSynth.triggerAttackRelease('16n'), 120)
        break
      default:
        this.clickSynth.triggerAttackRelease('16n')
    }
  }

  // ── Hex grid click ───────────────────────────────────────────────────
  playHexClick(type) {
    if (!this.hexSynth) return
    const note = HEX_NOTES[type] || 'C4'
    this.hexSynth.triggerAttack(note)
  }

  // ── Synaptic node toggle ─────────────────────────────────────────────
  playNodeToggle(engaged) {
    if (!this.warpSynth) return
    if (engaged) {
      // Ascending chirp C4 → E4
      this.warpSynth.triggerAttackRelease('C4', '16n')
      setTimeout(() => this.warpSynth.triggerAttackRelease('E4', '16n'), 80)
    } else {
      // Descending chirp E4 → C4
      this.warpSynth.triggerAttackRelease('E4', '16n')
      setTimeout(() => this.warpSynth.triggerAttackRelease('C4', '16n'), 80)
    }
  }

  // ── Alert sounds ─────────────────────────────────────────────────────
  playAlert(level) {
    if (!this.alertSynth) return
    switch (level) {
      case 'INFO':
        this.alertSynth.triggerAttackRelease('G4', '16n')
        break
      case 'WARN':
        this.alertSynth.triggerAttackRelease('A4', '8n')
        setTimeout(() => this.alertSynth.triggerAttackRelease('A4', '8n'), 200)
        break
      case 'CRIT':
        this.alertSynth.triggerAttackRelease('D3', '4n')
        break
    }
  }

  // ── Warp charge modulation ───────────────────────────────────────────
  setWarpCharge(val) {
    if (!this.warpSynth) return
    // Subtle hum that rises with charge — only audible above 20%
    if (val > 20) {
      const freq = 150 + (val / 100) * 600
      this.warpSynth.frequency.rampTo(freq, 0.5)
    }
  }

  // ── Combat alarm sequence ────────────────────────────────────────────
  playCombatToggle(active) {
    if (!this.combatSeq) return
    if (active) {
      Tone.getTransport().start()
      this.combatSeq.start(0)
      this.playButton('combat')
    } else {
      this.combatSeq.stop()
    }
  }

  // ── Cleanup ───────────────────────────────────────────────────────────
  dispose() {
    if (this._storeUnsub) this._storeUnsub()
    this.reactorOsc?.stop()
    this.reactorOsc?.dispose()
    this.reactorFilter?.dispose()
    this.reverb?.dispose()
    this.alertSynth?.dispose()
    this.clickSynth?.dispose()
    this.warpSynth?.dispose()
    this.hexSynth?.dispose()
    this.combatSeq?.dispose()
    this.combatSynth?.dispose()
    this.started = false
  }
}

export const soundEngine = new SoundEngine()
