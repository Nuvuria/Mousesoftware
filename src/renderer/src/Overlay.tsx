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

type FeatureStatus = {
    double: boolean
    rapidfire: boolean
    rightshooter: boolean
    scroll: boolean
}

const Overlay = () => {
  const [config, setConfig] = useState<OverlayConfig>({
      enabled: true,
      position: 'top-left',
      opacity: 0.8
  })

  const [features, setFeatures] = useState<FeatureStatus>({
      double: false,
      rapidfire: false,
      rightshooter: false,
      scroll: false
  })

  useEffect(() => {
      // Force body background to be transparent for overlay
      document.body.style.backgroundColor = 'transparent'
      document.documentElement.style.backgroundColor = 'transparent'

      // Listen for updates from main process
      const removeOverlayListener = window.electron.ipcRenderer.on('overlay-update', (_, data) => {
          if (data.config) setConfig(data.config)
          if (data.features) setFeatures(data.features)
      })

      // Listen for global state updates (hotkeys, etc)
      const removeStateListener = window.electron.ipcRenderer.on('state-update', (_, state) => {
          setFeatures({
              double: state.features.double.enabled,
              rapidfire: state.features.rapidfire.enabled,
              rightshooter: state.features.rightshooter.enabled,
              scroll: state.features.scroll.enabled
          })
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
            <FeatureItem name="DOUBLE CLICK" active={features.double} color="text-emerald-500" />
            <FeatureItem name="RAPID FIRE" active={features.rapidfire} color="text-rose-500" />
            <FeatureItem name="RIGHT MACRO" active={features.rightshooter} color="text-cyan-500" />
            <FeatureItem name="AUTO PING" active={features.scroll} color="text-yellow-500" />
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