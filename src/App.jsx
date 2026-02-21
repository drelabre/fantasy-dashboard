import React, { Suspense, lazy, useEffect } from 'react'
import { useDashboardStore } from './store/dashboardStore'

const TopBar    = lazy(() => import('./components/layout/TopBar'))
const BottomBar = lazy(() => import('./components/layout/BottomBar'))
const LeftPanel  = lazy(() => import('./components/panels/LeftPanel'))
const CenterPanel = lazy(() => import('./components/panels/CenterPanel'))
const RightPanel  = lazy(() => import('./components/panels/RightPanel'))

function LoadingSlot({ label }) {
  return (
    <div className="flex items-center justify-center h-full w-full bg-[#040d14] border border-cyan-500/10">
      <span className="font-mono text-cyan-500/40 text-xs tracking-widest animate-pulse">
        LOADING {label}...
      </span>
    </div>
  )
}

export default function App() {
  const combatMode = useDashboardStore(s => s.combatMode)
  const emergencyProtocol = useDashboardStore(s => s.emergencyProtocol)
  const warpEnabled = useDashboardStore(s => s.warpEnabled)
  const warpCharge = useDashboardStore(s => s.warpCharge)
  const setWarpCharge = useDashboardStore(s => s.setWarpCharge)

  // Warp charge accumulation
  useEffect(() => {
    if (!warpEnabled) return
    const id = setInterval(() => {
      const current = useDashboardStore.getState().warpCharge
      if (current < 100) setWarpCharge(Math.min(100, current + 0.4))
    }, 200)
    return () => clearInterval(id)
  }, [warpEnabled])

  // Dynamic root border/glow based on mode
  const rootBorder = emergencyProtocol
    ? 'border-2 border-red-500/60 shadow-[inset_0_0_60px_rgba(239,68,68,0.08)]'
    : combatMode
    ? 'border border-amber-500/30 shadow-[inset_0_0_40px_rgba(245,158,11,0.05)]'
    : 'border border-cyan-500/10'

  return (
    <div
      className={`w-screen h-screen flex flex-col overflow-hidden bg-[#020408] transition-all duration-700 ${rootBorder}`}
      style={{ fontFamily: 'Rajdhani, sans-serif' }}
    >
      {/* TOP BAR */}
      <div className="flex-none h-[62px]">
        <Suspense fallback={<LoadingSlot label="COMMAND INTERFACE" />}>
          <TopBar />
        </Suspense>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL */}
        <div className="flex-none w-[268px] border-r border-cyan-500/15 overflow-y-auto overflow-x-hidden">
          <Suspense fallback={<LoadingSlot label="REACTOR CONTROLS" />}>
            <LeftPanel />
          </Suspense>
        </div>

        {/* CENTER PANEL */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <Suspense fallback={<LoadingSlot label="HOLO DISPLAY" />}>
            <CenterPanel />
          </Suspense>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex-none w-[268px] border-l border-cyan-500/15 overflow-y-auto overflow-x-hidden">
          <Suspense fallback={<LoadingSlot label="NEURAL ARRAY" />}>
            <RightPanel />
          </Suspense>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="flex-none h-[38px] border-t border-cyan-500/15">
        <Suspense fallback={<LoadingSlot label="STATUS FEED" />}>
          <BottomBar />
        </Suspense>
      </div>
    </div>
  )
}
