import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing'
import * as THREE from 'three'
import { tachyonToColor, colorToThree } from '../../utils/colors'

// ─── Torus Knot Core ──────────────────────────────────────────────────────────

function CoreKnot({ reactorOutput, tachyonFrequency, combatMode, emergencyProtocol }) {
  const meshRef = useRef()
  const coreColor = combatMode ? '#ef4444' : tachyonToColor(tachyonFrequency)
  const [r, g, b] = colorToThree(coreColor)

  useFrame((_, delta) => {
    if (!meshRef.current) return
    const speed = 0.2 + (reactorOutput / 100) * 0.8
    meshRef.current.rotation.x += delta * speed * 0.7
    meshRef.current.rotation.y += delta * speed
    // Pulse scale
    const t = Date.now() * 0.002
    const pulse = emergencyProtocol
      ? 0.9 + 0.15 * Math.sin(t * 5)
      : 0.9 + 0.12 * Math.sin(t * 1.5 + reactorOutput * 0.05)
    const baseScale = 0.85 + (reactorOutput / 100) * 0.3
    meshRef.current.scale.setScalar(baseScale * pulse)
  })

  return (
    <mesh ref={meshRef}>
      <torusKnotGeometry args={[1, 0.3, 128, 16, 2, 3]} />
      <meshStandardMaterial
        color={[r, g, b]}
        emissive={[r, g, b]}
        emissiveIntensity={emergencyProtocol ? 2.5 : 1.4 + (reactorOutput / 100) * 0.8}
        metalness={0.7}
        roughness={0.2}
      />
    </mesh>
  )
}

// ─── Orbiting Ring ────────────────────────────────────────────────────────────

function OrbitRing({ inclination, speed, radius, coreColor }) {
  const groupRef = useRef()
  const [r, g, b] = colorToThree(coreColor)

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.rotation.y += delta * speed
    groupRef.current.rotation.z += delta * speed * 0.3
  })

  return (
    <group ref={groupRef} rotation={[inclination, 0, 0]}>
      <mesh>
        <torusGeometry args={[radius, 0.03, 8, 64]} />
        <meshStandardMaterial
          color={[r, g, b]}
          emissive={[r, g, b]}
          emissiveIntensity={0.8}
          transparent
          opacity={0.6}
          wireframe={false}
        />
      </mesh>
    </group>
  )
}

// ─── Particle Cloud ───────────────────────────────────────────────────────────

function ParticleCloud({ darkMatterDensity, coreColor }) {
  const COUNT = 800
  const pointsRef = useRef()
  const [r, g, b] = colorToThree(coreColor)

  const { positions, sizes } = useMemo(() => {
    const pos   = new Float32Array(COUNT * 3)
    const sizes = new Float32Array(COUNT)

    for (let i = 0; i < COUNT; i++) {
      // Sphere distribution
      const theta = Math.random() * Math.PI * 2
      const phi   = Math.acos(2 * Math.random() - 1)
      const radius = 2.5 + Math.random() * 1.2
      pos[i * 3]     = radius * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = radius * Math.cos(phi)
      sizes[i] = Math.random()
    }
    return { positions: pos, sizes }
  }, [])

  useFrame((_, delta) => {
    if (!pointsRef.current) return
    pointsRef.current.rotation.y += delta * 0.04
    pointsRef.current.rotation.x += delta * 0.015
  })

  const particleSize = 0.02 + (darkMatterDensity / 100) * 0.06

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={COUNT}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={new THREE.Color(r, g, b)}
        size={particleSize}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </points>
  )
}

// ─── Scene ────────────────────────────────────────────────────────────────────

function Scene({ reactorOutput, tachyonFrequency, combatMode, emergencyProtocol, darkMatterDensity }) {
  const coreColor   = combatMode ? '#ef4444' : tachyonToColor(tachyonFrequency)
  const [lr, lg, lb] = colorToThree(coreColor)
  const lightIntensity = 1 + (reactorOutput / 100) * 2.5
  const bloomIntensity = emergencyProtocol ? 3.5 : 1.4 + (reactorOutput / 100) * 0.8

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.1} />
      <pointLight
        position={[0, 0, 0]}
        color={new THREE.Color(lr, lg, lb)}
        intensity={lightIntensity}
        distance={8}
      />
      <pointLight position={[3, 2, 1]} color="#00f5ff" intensity={0.3} />

      {/* Central torus knot */}
      <CoreKnot
        reactorOutput={reactorOutput}
        tachyonFrequency={tachyonFrequency}
        combatMode={combatMode}
        emergencyProtocol={emergencyProtocol}
      />

      {/* 3 Orbiting rings at different inclinations */}
      <OrbitRing inclination={0}                  speed={0.4}  radius={2.2} coreColor={coreColor} />
      <OrbitRing inclination={Math.PI / 3}        speed={-0.3} radius={2.3} coreColor={coreColor} />
      <OrbitRing inclination={(Math.PI * 2) / 3}  speed={0.55} radius={2.1} coreColor={coreColor} />

      {/* Particle cloud */}
      <ParticleCloud darkMatterDensity={darkMatterDensity} coreColor={coreColor} />

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          intensity={bloomIntensity}
          luminanceThreshold={0.3}
          luminanceSmoothing={0.4}
          radius={0.6}
        />
        <ChromaticAberration offset={[0.002, 0.002]} />
      </EffectComposer>
    </>
  )
}

// ─── Cardinal readout helpers ─────────────────────────────────────────────────

function CardinalReadout({ dir, label, value, coreColor }) {
  const baseStyle = {
    position: 'absolute',
    pointerEvents: 'none',
    userSelect: 'none',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: dir === 'E' ? 'flex-start' : dir === 'W' ? 'flex-end' : 'center',
    textAlign: dir === 'E' ? 'left' : dir === 'W' ? 'right' : 'center',
  }

  const posStyle = {
    N: { top: 0, left: '50%', transform: 'translateX(-50%)' },
    E: { right: 0, top: '50%', transform: 'translateY(-50%)' },
    S: { bottom: 0, left: '50%', transform: 'translateX(-50%)' },
    W: { left: 0, top: '50%', transform: 'translateY(-50%)' },
  }[dir]

  const lineStyle = {
    background: coreColor,
    opacity: 0.4,
  }

  return (
    <div style={{ ...baseStyle, ...posStyle }}>
      {dir === 'N' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 2 }}>
          <span style={{ fontFamily: 'monospace', fontSize: 9, letterSpacing: '0.25em', color: coreColor, opacity: 0.7 }}>{label}</span>
          <span style={{ fontFamily: 'Orbitron, monospace', fontSize: 12, fontWeight: 700, color: coreColor, textShadow: `0 0 8px ${coreColor}` }}>{value}</span>
          <div style={{ width: 1, height: 12, marginTop: 2, ...lineStyle }} />
        </div>
      )}
      {dir === 'S' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 2 }}>
          <div style={{ width: 1, height: 12, marginBottom: 2, ...lineStyle }} />
          <span style={{ fontFamily: 'monospace', fontSize: 9, letterSpacing: '0.25em', color: coreColor, opacity: 0.7 }}>{label}</span>
          <span style={{ fontFamily: 'Orbitron, monospace', fontSize: 12, fontWeight: 700, color: coreColor, textShadow: `0 0 8px ${coreColor}` }}>{value}</span>
        </div>
      )}
      {dir === 'E' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginLeft: 8 }}>
          <div style={{ width: 12, height: 1, marginBottom: 2, ...lineStyle }} />
          <span style={{ fontFamily: 'monospace', fontSize: 9, letterSpacing: '0.25em', color: coreColor, opacity: 0.7 }}>{label}</span>
          <span style={{ fontFamily: 'Orbitron, monospace', fontSize: 12, fontWeight: 700, color: coreColor, textShadow: `0 0 8px ${coreColor}` }}>{value}</span>
        </div>
      )}
      {dir === 'W' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginRight: 8 }}>
          <div style={{ width: 12, height: 1, marginBottom: 2, alignSelf: 'flex-end', ...lineStyle }} />
          <span style={{ fontFamily: 'monospace', fontSize: 9, letterSpacing: '0.25em', color: coreColor, opacity: 0.7 }}>{label}</span>
          <span style={{ fontFamily: 'Orbitron, monospace', fontSize: 12, fontWeight: 700, color: coreColor, textShadow: `0 0 8px ${coreColor}` }}>{value}</span>
        </div>
      )}
    </div>
  )
}

// ─── Main Export ─────────────────────────────────────────────────────────────

export default function QuantumCore3D({
  reactorOutput,
  tachyonFrequency,
  warpEnabled,
  combatMode,
  emergencyProtocol,
  darkMatterDensity,
}) {
  const coreColor = combatMode ? '#ef4444' : tachyonToColor(tachyonFrequency)

  // Cardinal values
  const flux  = Math.round(reactorOutput * 9.87)
  const sync  = Math.round((reactorOutput + tachyonFrequency * 3) % 100)
  const phase = ((tachyonFrequency * 1.37 + reactorOutput * 0.031) % 10).toFixed(1)
  const drift = (((reactorOutput - 50) / 50) * 2.7).toFixed(1)

  const cardinals = [
    { dir: 'N', label: 'FLUX',  value: flux },
    { dir: 'E', label: 'SYNC',  value: `${sync}%` },
    { dir: 'S', label: 'PHASE', value: phase },
    { dir: 'W', label: 'DRIFT', value: `±${Math.abs(drift)}` },
  ]

  return (
    <div style={{ position: 'relative', width: 340, height: 340 }}>
      {/* R3F Canvas — transparent bg to let panel CSS show through */}
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Scene
          reactorOutput={reactorOutput}
          tachyonFrequency={tachyonFrequency}
          combatMode={combatMode}
          emergencyProtocol={emergencyProtocol}
          darkMatterDensity={darkMatterDensity}
        />
      </Canvas>

      {/* Cardinal readouts overlaid on canvas */}
      {cardinals.map(({ dir, label, value }) => (
        <CardinalReadout
          key={dir}
          dir={dir}
          label={label}
          value={value}
          coreColor={coreColor}
        />
      ))}

      {/* Center readout: reactor % */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      >
        <span
          style={{
            fontFamily: 'Orbitron, monospace',
            fontWeight: 900,
            fontSize: 26,
            lineHeight: 1,
            color: coreColor,
            textShadow: `0 0 16px ${coreColor}, 0 0 32px ${coreColor}`,
          }}
        >
          {Math.round(reactorOutput)}
        </span>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 9,
            letterSpacing: '0.25em',
            marginTop: 2,
            color: coreColor,
            opacity: 0.65,
          }}
        >
          OUTPUT
        </span>
      </div>
    </div>
  )
}
