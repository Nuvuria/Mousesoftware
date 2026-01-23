import { useEffect, useState } from 'react'

// Re-define if not easily importable from App.tsx without circular deps
function classNames(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(' ')
}

type OverlayConfig = {
    enabled: boolean
    position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
    opacity: number
}

type FeatureInfo = {
    enabled: boolean
    showInOverlay?: boolean
}

type FeatureStatus = {
    double: FeatureInfo
    rapidfire: FeatureInfo
    rightshooter: FeatureInfo
    scroll: FeatureInfo
}

type Macro = {
    id: string
    name: string
    enabled: boolean
    color?: string
}

const Overlay = () => {
  const [config, setConfig] = useState<OverlayConfig>({
      enabled: true,
      position: 'top-left',
      opacity: 0.8
  })

  const [features, setFeatures] = useState<FeatureStatus>({
      double: { enabled: false, showInOverlay: true },
      rapidfire: { enabled: false, showInOverlay: true },
      rightshooter: { enabled: false, showInOverlay: true },
      scroll: { enabled: false, showInOverlay: true }
  })

  const [macros, setMacros] = useState<Macro[]>([])

  useEffect(() => {
      // Force body background to be transparent for overlay
      document.body.style.backgroundColor = 'transparent'
      document.documentElement.style.backgroundColor = 'transparent'

      // Listen for updates from main process
      const removeOverlayListener = window.electron.ipcRenderer.on('overlay-update', (_, data) => {
          if (data.config) setConfig(data.config)
          if (data.features) {
             setFeatures({
                 double: { enabled: data.features.double.enabled, showInOverlay: data.features.double.showInOverlay },
                 rapidfire: { enabled: data.features.rapidfire.enabled, showInOverlay: data.features.rapidfire.showInOverlay },
                 rightshooter: { enabled: data.features.rightshooter.enabled, showInOverlay: data.features.rightshooter.showInOverlay },
                 scroll: { enabled: data.features.scroll.enabled, showInOverlay: data.features.scroll.showInOverlay }
             })
          }
          if (data.macros) setMacros(data.macros)
      })

      // Listen for global state updates (hotkeys, etc)
      const removeStateListener = window.electron.ipcRenderer.on('state-update', (_, state) => {
          setFeatures({
              double: { enabled: state.features.double.enabled, showInOverlay: state.features.double.showInOverlay },
              rapidfire: { enabled: state.features.rapidfire.enabled, showInOverlay: state.features.rapidfire.showInOverlay },
              rightshooter: { enabled: state.features.rightshooter.enabled, showInOverlay: state.features.rightshooter.showInOverlay },
              scroll: { enabled: state.features.scroll.enabled, showInOverlay: state.features.scroll.showInOverlay }
          })
          if (state.macros) {
              setMacros(state.macros.filter((m: any) => m.showInOverlay !== false))
          }
      })

      // Request initial state
      window.electron.ipcRenderer.send('request-overlay-state')

      return () => {
          removeOverlayListener()
          removeStateListener()
          // Restore background if unmounted (though overlay window usually stays open)
          document.body.style.backgroundColor = ''
          document.documentElement.style.backgroundColor = ''
      }
  }, [])

  if (!config.enabled) return null

  const positionClasses = {
      'top-left': 'top-4 left-4',
      'top-right': 'top-4 right-4',
      'bottom-left': 'bottom-4 left-4',
      'bottom-right': 'bottom-4 right-4'
  }

  return (
    <div 
        className={classNames(
            "fixed p-3 rounded-lg bg-black text-white font-mono text-[10px] uppercase tracking-wider shadow-none pointer-events-none select-none transition-all duration-300",
            positionClasses[config.position]
        )}
        style={{ 
            opacity: config.opacity,
            // Remove bordas e efeitos extras para ficar limpo
            border: 'none',
            backdropFilter: 'none'
        }}
    >
        <div className="space-y-1">
            {(features.double.showInOverlay ?? true) && <FeatureItem name="DOUBLE CLICK" active={features.double.enabled} color="text-emerald-500" />}
            {(features.rapidfire.showInOverlay ?? true) && <FeatureItem name="RAPID FIRE" active={features.rapidfire.enabled} color="text-rose-500" />}
            {(features.rightshooter.showInOverlay ?? true) && <FeatureItem name="RIGHT MACRO" active={features.rightshooter.enabled} color="text-cyan-500" />}
            {(features.scroll.showInOverlay ?? true) && <FeatureItem name="AUTO PING" active={features.scroll.enabled} color="text-yellow-500" />}
            
            {/* User Macros */}
            {macros.length > 0 && (
                <div className="pt-1 mt-1 border-t border-white/10 space-y-1">
                    {macros.map(macro => (
                        <FeatureItem 
                            key={macro.id} 
                            name={macro.name} 
                            active={macro.enabled} 
                            color={macro.color || "text-purple-500"} 
                        />
                    ))}
                </div>
            )}
        </div>
    </div>
  )
}

const FeatureItem = ({ name, active, color }: { name: string, active: boolean, color: string }) => (
    <div className="flex items-center justify-between gap-4 min-w-[120px]">
        <span className={active ? "text-white font-bold" : "text-zinc-600"}>{name}</span>
        <div className={classNames(
            "w-1.5 h-1.5 rounded-full transition-all",
            active ? `bg-current ${color}` : "bg-zinc-900"
        )} />
    </div>
)

export default Overlay