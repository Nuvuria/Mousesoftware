import { useState, useEffect, useRef } from 'react'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

// Helper for classes
function cn(...inputs: (string | undefined | null | false)[]): string {
  return twMerge(clsx(inputs))
}

type FeatureConfig = {
  enabled: boolean
  params: Record<string, number>
  hotkey: string
  triggerButton?: 'left' | 'right' | 'middle'
  showInOverlay?: boolean
}

type AppState = {
  active: boolean
  features: {
      scroll: FeatureConfig
      double: FeatureConfig
      rapidfire: FeatureConfig
      rightshooter: FeatureConfig
    }
  macros: Macro[]
}

const ClickTester = () => {
  const [activeButtons, setActiveButtons] = useState<Set<number>>(new Set())
  const [logs, setLogs] = useState<{id: number, msg: string, time: number}[]>([])
  const [lastClickTime, setLastClickTime] = useState<number>(0)
  const [cps, setCps] = useState(0)
  
  const clickCountRef = useRef(0)

  // Contadores Totais
  const [totalLeft, setTotalLeft] = useState(0)
  const [totalMiddle, setTotalMiddle] = useState(0)
  const [totalRight, setTotalRight] = useState(0)

  // Reset CPS every second
  useEffect(() => {
    const i = setInterval(() => {
        setCps(clickCountRef.current)
        clickCountRef.current = 0
    }, 1000)
    return () => clearInterval(i)
  }, [])

  const handleDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const btn = e.button // 0: Left, 1: Middle, 2: Right
    
    setActiveButtons(prev => {
        const next = new Set(prev)
        next.add(btn)
        return next
    })

    const now = performance.now()
    const delay = lastClickTime ? (now - lastClickTime).toFixed(1) : 0
    setLastClickTime(now)
    
    clickCountRef.current += 1
    
    // Update Totals
    if (btn === 0) setTotalLeft(p => p + 1)
    if (btn === 1) setTotalMiddle(p => p + 1)
    if (btn === 2) setTotalRight(p => p + 1)

    const btnName = btn === 0 ? 'ESQ' : btn === 1 ? 'MEIO' : 'DIR'
    addLog(`${btnName} PRESSIONADO (${delay}ms)`)
  }

  const handleUp = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const btn = e.button
    setActiveButtons(prev => {
        const next = new Set(prev)
        next.delete(btn)
        return next
    })
  }
  
  const resetCounters = () => {
      setTotalLeft(0)
      setTotalMiddle(0)
      setTotalRight(0)
      setLogs([])
  }

  const addLog = (msg: string) => {
      setLogs(prev => [{id: Date.now(), msg, time: Date.now()}, ...prev].slice(0, 5))
  }

  return (
    <div 
        className="p-5 rounded-2xl bg-zinc-900/40 border border-white/5 mt-6 select-none"
        onContextMenu={(e) => e.preventDefault()}
    >
        <h3 className="text-lg font-bold text-zinc-300 mb-4 flex justify-between items-center">
            <span>Área de Teste de Cliques</span>
            <div className="flex items-center gap-3">
               <button 
                  onClick={resetCounters}
                  className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
               >
                  Zerar
               </button>
               <span className="text-xs font-mono bg-zinc-800 px-2 py-1 rounded text-zinc-400">CPS: {cps}</span>
            </div>
        </h3>
        
        <div 
            className="h-32 bg-zinc-950 rounded-xl border-2 border-dashed border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-center gap-4 cursor-crosshair relative overflow-hidden"
            onMouseDown={handleDown}
            onMouseUp={handleUp}
            onMouseLeave={() => setActiveButtons(new Set())}
        >
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 text-zinc-700 text-sm font-bold tracking-widest uppercase">
                Clique aqui para testar
            </div>

            {/* Visual Indicators with Counters */}
            <div className={cn(
                "w-16 h-16 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-75 z-10",
                activeButtons.has(0) ? "bg-cyan-500 border-cyan-400 text-white scale-95 shadow-[0_0_20px_rgba(6,182,212,0.5)]" : "bg-zinc-900 border-zinc-700 text-zinc-600"
            )}>
                <span className="font-bold text-lg">L</span>
                <span className="text-[10px] font-mono opacity-80">{totalLeft}</span>
            </div>
            
            <div className={cn(
                "w-12 h-16 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-75 z-10",
                activeButtons.has(1) ? "bg-emerald-500 border-emerald-400 text-white scale-95 shadow-[0_0_20px_rgba(16,185,129,0.5)]" : "bg-zinc-900 border-zinc-700 text-zinc-600"
            )}>
                <span className="font-bold text-lg">M</span>
                <span className="text-[10px] font-mono opacity-80">{totalMiddle}</span>
            </div>
            
            <div className={cn(
                "w-16 h-16 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-75 z-10",
                activeButtons.has(2) ? "bg-rose-500 border-rose-400 text-white scale-95 shadow-[0_0_20px_rgba(244,63,94,0.5)]" : "bg-zinc-900 border-zinc-700 text-zinc-600"
            )}>
                <span className="font-bold text-lg">R</span>
                <span className="text-[10px] font-mono opacity-80">{totalRight}</span>
            </div>
        </div>

        <div className="mt-3 space-y-1 h-20 overflow-hidden">
            {logs.map(log => (
                <div key={log.id} className="text-[10px] font-mono text-zinc-500 flex justify-between border-b border-white/5 pb-0.5">
                    <span>{log.msg}</span>
                    <span className="opacity-50">{new Date(log.time).toLocaleTimeString().split(' ')[0]}</span>
                </div>
            ))}
        </div>
    </div>
  )
}

const HotkeyRecorder = ({ value, onChange }: { value: string, onChange: (key: string) => void }) => {
  const [recording, setRecording] = useState(false)

  useEffect(() => {
    if (!recording) return

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      
      let key = e.key.toUpperCase()
      if (key === 'ESCAPE') {
          setRecording(false)
          return
      }
      
      // Prevent modifier only
      if (['CONTROL', 'SHIFT', 'ALT', 'META'].includes(key)) return

      const parts: string[] = []
      if (e.ctrlKey) parts.push('Ctrl')
      if (e.shiftKey) parts.push('Shift')
      if (e.altKey) parts.push('Alt')
      if (e.metaKey) parts.push('Command')
      
      if (!['CONTROL', 'SHIFT', 'ALT', 'META'].includes(key)) {
          parts.push(key)
      }
      
      const shortcut = parts.join('+')
      if (shortcut) {
          onChange(shortcut)
          setRecording(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [recording, onChange])

  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        setRecording(true)
      }}
      className={cn(
        "text-[10px] font-bold uppercase tracking-widest mt-1 px-2 py-0.5 rounded-md inline-block border transition-all min-w-[60px] text-center z-50 relative",
        recording 
          ? "text-white bg-red-500 border-red-500 animate-pulse"
          : "text-zinc-500 bg-zinc-800/50 border-white/5 hover:bg-zinc-700 hover:text-white"
      )}
    >
      {recording ? "PRESSIONE..." : (value ? `ATALHO: ${value}` : "DEFINIR")}
    </button>
  )
}

const FeatureCard = ({
  title,
  shortcut,
  onShortcutChange,
  description,
  enabled,
  onToggle,
  children
}: {
  title: string
  shortcut?: string
  onShortcutChange?: (key: string) => void
  description: string
  enabled: boolean
  onToggle: () => void
  children?: React.ReactNode
}): React.ReactNode => {
  return (
    <div
      className={cn(
        'group relative p-5 rounded-2xl border transition-all duration-300 overflow-hidden',
        enabled
          ? 'bg-zinc-900/80 border-cyan-500/50 shadow-[0_0_30px_-5px_rgba(6,182,212,0.15)]'
          : 'bg-zinc-900/40 border-white/5 hover:border-white/10 hover:bg-zinc-900/60'
      )}
    >
      {/* Active Glow Background */}
      {enabled && (
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-blue-600/5 pointer-events-none" />
      )}

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className={cn(
              "text-lg font-bold tracking-tight transition-colors",
              enabled ? "text-cyan-50" : "text-zinc-300"
            )}>
              {title}
            </h3>
            {onShortcutChange ? (
               <HotkeyRecorder value={shortcut || ''} onChange={onShortcutChange} />
            ) : (
                shortcut && (
                   <div className={cn(
                      "text-[10px] font-bold uppercase tracking-widest mt-1 px-2 py-0.5 rounded-md inline-block border",
                      enabled 
                        ? "text-cyan-400 bg-cyan-950/30 border-cyan-500/20" 
                        : "text-zinc-500 bg-zinc-800/50 border-white/5"
                   )}>
                     Atalho: {shortcut}
                   </div>
                )
            )}
            <p className="text-xs text-zinc-500 font-medium mt-2">{description}</p>
          </div>
          <button
            onClick={onToggle}
            className={cn(
              'w-12 h-6 rounded-full relative transition-all duration-300 ease-out shadow-inner',
              enabled ? 'bg-cyan-500 shadow-cyan-900/50' : 'bg-zinc-800 shadow-black/50'
            )}
          >
            <span
              className={cn(
                'absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 cubic-bezier(0.34, 1.56, 0.64, 1)',
                enabled ? 'translate-x-6' : 'translate-x-0'
              )}
            />
          </button>
        </div>
        <div
          className={cn(
            'space-y-4 transition-all duration-300',
            enabled ? 'opacity-100 translate-y-0' : 'opacity-70 translate-y-0'
          )}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

// --- Macro Types ---
export type MacroActionType = 'mouse' | 'delay'

export type MacroAction = {
  id: string
  type: MacroActionType
  button?: 'left' | 'right' | 'middle'
  action?: 'click' | 'down' | 'up'
  duration?: number
}

export type Macro = {
  id: string
  name: string
  triggerButton: 'left' | 'right' | 'middle' | 'side1' | 'side2'
  actions: MacroAction[]
  enabled: boolean
  loopCount?: number
  loopDelay?: number
  showInOverlay?: boolean
  color?: string
}

// --- Macro Components ---

const MacroEditor = ({ 
    macro, 
    onSave, 
    onCancel 
}: { 
    macro?: Macro, 
    onSave: (m: Macro) => void, 
    onCancel: () => void 
}) => {
    const [name, setName] = useState(macro?.name || 'Novo Macro')
    const [trigger, setTrigger] = useState<Macro['triggerButton']>(macro?.triggerButton || 'middle')
    const [actions, setActions] = useState<MacroAction[]>(macro?.actions || [])
    const [loopCount, setLoopCount] = useState<number>(macro?.loopCount || 1)
    const [loopDelay, setLoopDelay] = useState<number>(macro?.loopDelay || 10)
    const [showInOverlay, setShowInOverlay] = useState<boolean>(macro?.showInOverlay ?? true)
    const [color, setColor] = useState<string>(macro?.color || 'text-purple-500')

    const colors = [
        { name: 'Roxo', value: 'text-purple-500', bg: 'bg-purple-500' },
        { name: 'Ciano', value: 'text-cyan-500', bg: 'bg-cyan-500' },
        { name: 'Vermelho', value: 'text-rose-500', bg: 'bg-rose-500' },
        { name: 'Verde', value: 'text-emerald-500', bg: 'bg-emerald-500' },
        { name: 'Amarelo', value: 'text-yellow-500', bg: 'bg-yellow-500' },
        { name: 'Laranja', value: 'text-orange-500', bg: 'bg-orange-500' },
        { name: 'Rosa', value: 'text-pink-500', bg: 'bg-pink-500' },
        { name: 'Azul', value: 'text-blue-500', bg: 'bg-blue-500' },
    ]

    const addAction = (type: MacroActionType) => {
        setActions([...actions, {
            id: Math.random().toString(36).substr(2, 9),
            type,
            button: 'left',
            action: 'click',
            duration: 50
        }])
    }

    const updateAction = (id: string, updates: Partial<MacroAction>) => {
        setActions(actions.map(a => a.id === id ? { ...a, ...updates } : a))
    }

    const removeAction = (id: string) => {
        setActions(actions.filter(a => a.id !== id))
    }

    const handleSave = () => {
        onSave({
            id: macro?.id || Math.random().toString(36).substr(2, 9),
            name,
            triggerButton: trigger,
            actions,
            enabled: macro?.enabled ?? true,
            loopCount,
            loopDelay,
            showInOverlay,
            color
        })
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white">Editor de Macro</h3>
                    <button onClick={onCancel} className="text-zinc-500 hover:text-white">✕</button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1 space-y-6">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1">
                            <label className="block text-xs font-bold text-zinc-500 mb-1">NOME</label>
                            <input 
                                value={name} 
                                onChange={e => setName(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        <div className="col-span-1">
                            <label className="block text-xs font-bold text-zinc-500 mb-1">GATILHO (BOTÃO)</label>
                            <select 
                                value={trigger}
                                onChange={e => setTrigger(e.target.value as any)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none"
                            >
                                <option value="left">Botão Esquerdo</option>
                                <option value="right">Botão Direito</option>
                                <option value="middle">Botão do Meio</option>
                            </select>
                        </div>
                        <div className="col-span-1">
                            <label className="block text-xs font-bold text-zinc-500 mb-1">REPETIÇÕES</label>
                            <input 
                                type="number"
                                min="1"
                                max="100"
                                value={loopCount} 
                                onChange={e => setLoopCount(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        <div className="col-span-1">
                            <label className="block text-xs font-bold text-zinc-500 mb-1">DELAY DO LOOP (MS)</label>
                            <input 
                                type="number"
                                min="0"
                                max="10000"
                                value={loopDelay} 
                                onChange={e => setLoopDelay(Math.max(0, parseInt(e.target.value) || 0))}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                         <input 
                             type="checkbox" 
                             id="showOverlay"
                             checked={showInOverlay} 
                             onChange={e => setShowInOverlay(e.target.checked)}
                             className="rounded bg-zinc-950 border-zinc-800 text-cyan-500 focus:ring-0 w-4 h-4 cursor-pointer accent-cyan-500"
                         />
                         <label htmlFor="showOverlay" className="text-xs text-zinc-400 cursor-pointer select-none hover:text-zinc-300">Mostrar status deste macro na Sobreposição (HUD)</label>
                    </div>

                    {showInOverlay && (
                        <div>
                             <label className="block text-xs font-bold text-zinc-500 mb-2">COR NA SOBREPOSIÇÃO</label>
                             <div className="flex gap-2">
                                 {colors.map(c => (
                                     <button
                                         key={c.value}
                                         onClick={() => setColor(c.value)}
                                         title={c.name}
                                         className={`w-6 h-6 rounded-full border-2 transition-all ${c.bg} ${color === c.value ? 'border-white scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                                     />
                                 ))}
                             </div>
                        </div>
                    )}
 
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-xs font-bold text-zinc-500">SEQUÊNCIA DE AÇÕES</label>
                            <div className="flex gap-2">
                                <button onClick={() => addAction('mouse')} className="text-xs bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded text-cyan-400 border border-cyan-500/20">+ Mouse</button>
                                <button onClick={() => addAction('delay')} className="text-xs bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded text-amber-400 border border-amber-500/20">+ Delay</button>
                            </div>
                        </div>
                        
                        <div className="space-y-2 bg-zinc-950/50 p-2 rounded-lg min-h-[100px] border border-zinc-800/50">
                            {actions.length === 0 && (
                                <div className="text-center text-zinc-600 text-sm py-8">Nenhuma ação adicionada.</div>
                            )}
                            {actions.map((action, idx) => (
                                <div key={action.id} className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 p-2 rounded group">
                                    <span className="text-xs font-mono text-zinc-600 w-6 text-center">{idx + 1}</span>
                                    
                                    {action.type === 'delay' ? (
                                        <div className="flex-1 flex items-center gap-2">
                                            <span className="text-amber-500 text-xs font-bold px-2 py-0.5 bg-amber-500/10 rounded">DELAY</span>
                                            <input 
                                                type="number" 
                                                value={action.duration}
                                                onChange={e => updateAction(action.id, { duration: parseInt(e.target.value) || 0 })}
                                                className="w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-white text-center"
                                            />
                                            <span className="text-zinc-500 text-xs">ms</span>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex items-center gap-2">
                                            <span className="text-cyan-500 text-xs font-bold px-2 py-0.5 bg-cyan-500/10 rounded">MOUSE</span>
                                            <select 
                                                value={action.button}
                                                onChange={e => updateAction(action.id, { button: e.target.value as any })}
                                                className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-white"
                                            >
                                                <option value="left">Esquerdo</option>
                                                <option value="right">Direito</option>
                                                <option value="middle">Meio</option>
                                            </select>
                                            <select 
                                                value={action.action}
                                                onChange={e => updateAction(action.id, { action: e.target.value as any })}
                                                className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-white"
                                            >
                                                <option value="click">Clique (Down+Up)</option>
                                                <option value="down">Pressionar (Down)</option>
                                                <option value="up">Soltar (Up)</option>
                                            </select>
                                        </div>
                                    )}

                                    <button onClick={() => removeAction(action.id)} className="text-zinc-600 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-zinc-800 flex justify-end gap-3">
                    <button onClick={onCancel} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Cancelar</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-cyan-900/20">Salvar Macro</button>
                </div>
            </div>
        </div>
    )
}

const MacroManager = ({ macros, onUpdate }: { macros: Macro[], onUpdate: (macros: Macro[]) => void }) => {
    const [editingMacro, setEditingMacro] = useState<Macro | null>(null)
    const [isCreating, setIsCreating] = useState(false)

    const handleDelete = (id: string) => {
        onUpdate(macros.filter(m => m.id !== id))
    }

    const handleSave = (macro: Macro) => {
        if (isCreating) {
            onUpdate([...macros, macro])
            setIsCreating(false)
        } else {
            onUpdate(macros.map(m => m.id === macro.id ? macro : m))
            setEditingMacro(null)
        }
    }

    const toggleEnabled = (id: string) => {
        onUpdate(macros.map(m => m.id === id ? { ...m, enabled: !m.enabled } : m))
    }

    return (
        <div className="space-y-6">
            {(editingMacro || isCreating) && (
                <MacroEditor 
                    macro={editingMacro || undefined} 
                    onSave={handleSave} 
                    onCancel={() => { setEditingMacro(null); setIsCreating(false) }} 
                />
            )}

            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Meus Macros</h2>
                <button 
                    onClick={() => setIsCreating(true)}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-bold flex items-center gap-2"
                >
                    <span>+</span> Novo Macro
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {macros.length === 0 && (
                    <div className="col-span-2 text-center py-12 border-2 border-dashed border-zinc-800 rounded-xl">
                        <p className="text-zinc-500">Nenhum macro criado.</p>
                    </div>
                )}
                {macros.map(macro => (
                    <div key={macro.id} className={cn(
                        "p-4 rounded-xl border transition-all relative group",
                        macro.enabled ? "bg-zinc-900/80 border-cyan-500/30" : "bg-zinc-900/40 border-zinc-800 opacity-70"
                    )}>
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <h3 className="font-bold text-white text-lg">{macro.name}</h3>
                                <div className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                                    <span className="bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-300">
                                        {macro.triggerButton === 'left' ? 'Left Click' : 
                                         macro.triggerButton === 'right' ? 'Right Click' : 
                                         macro.triggerButton === 'middle' ? 'Middle Click' : macro.triggerButton}
                                    </span>
                                    <span>•</span>
                                    <span>{macro.actions.length} ações</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => toggleEnabled(macro.id)}
                                className={cn(
                                    "w-10 h-5 rounded-full relative transition-colors",
                                    macro.enabled ? "bg-cyan-500" : "bg-zinc-700"
                                )}
                            >
                                <span className={cn(
                                    "absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform",
                                    macro.enabled ? "translate-x-5" : "translate-x-0"
                                )} />
                            </button>
                        </div>
                        
                        <div className="flex gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setEditingMacro(macro)} className="flex-1 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold rounded text-zinc-300">EDITAR</button>
                            <button onClick={() => handleDelete(macro.id)} className="px-3 py-1.5 bg-rose-950/30 hover:bg-rose-900/50 text-rose-500 text-xs font-bold rounded border border-rose-900/20">EXCLUIR</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

function App(): React.JSX.Element {
  const [isActivated, setIsActivated] = useState<boolean | null>(null)

  useEffect(() => {
    const checkLicense = async () => {
      const valid = await window.electron.ipcRenderer.invoke('verify-local-license')
      setIsActivated(valid)
    }
    checkLicense()
  }, [])

  const handleActivation = async (key: string) => {
    const res = await window.electron.ipcRenderer.invoke('activate-license', { key })
    if (res.success) {
      setIsActivated(true)
    }
    return res
  }

  const [state, setState] = useState<AppState>({
    active: true,
    features: {
      scroll: { enabled: false, params: { interval: 4 }, hotkey: 'F3' },
      double: { enabled: false, params: { delay: 50 }, hotkey: 'F1' },
      rapidfire: { enabled: false, params: { delay: 100 }, hotkey: 'F4' },
      rightshooter: { enabled: false, params: { shots: 3, delay: 50 }, hotkey: 'F5' }
    },
    macros: []
  })

  const [deviceStatus, setDeviceStatus] = useState<'connected' | 'fallback' | 'disconnected'>('disconnected')
  const [availableDevices, setAvailableDevices] = useState<{vendorId: number, productId: number, manufacturer?: string, product?: string, usage?: number, usagePage?: number}[]>([])
  const [, setShowDeviceList] = useState(false)

  const [introDone, setIntroDone] = useState(false)

  const [overlayConfig, setOverlayConfig] = useState<{
      enabled: boolean
      position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
      opacity: number
  }>({
      enabled: false,
      position: 'top-left',
      opacity: 0.8
  })

  const updateOverlayConfig = (updates: Partial<typeof overlayConfig>) => {
      const newConfig = { ...overlayConfig, ...updates }
      setOverlayConfig(newConfig)
      window.electron.ipcRenderer.send('set-overlay-config', newConfig)
  }

  // Intro Animation
  useEffect(() => {
      const timer = setTimeout(() => setIntroDone(true), 2500)
      return () => clearTimeout(timer)
  }, [])

  // Sync with Backend
  useEffect(() => {
    // Load saved config on startup
    window.electron.ipcRenderer.invoke('get-initial-state').then((savedConfig) => {
        setState(prev => ({
            ...prev,
            active: savedConfig.active,
            features: savedConfig.features
        }))
        setOverlayConfig(savedConfig.overlay)
        
        // Push to engine to ensure sync
        window.electron.ipcRenderer.send('update-config', { active: savedConfig.active, features: savedConfig.features })
        window.electron.ipcRenderer.send('set-overlay-config', savedConfig.overlay)
    })

    window.electron.ipcRenderer.on('device-status', (_, status) => {
      setDeviceStatus(status as any)
    })

    window.electron.ipcRenderer.on('state-update', (_, newState) => {
      setState(newState)
    })
  }, [])

  const scanDevices = async () => {
    setAvailableDevices([]) 
    const devices = await window.electron.ipcRenderer.invoke('list-devices')
    setAvailableDevices(devices)
    setShowDeviceList(true)
    
    // Auto-connect removed per user request
    /*
    if (devices.length === 1) {
        selectDevice(devices[0].vendorId, devices[0].productId)
    }
    */
  }

  const selectDevice = (vid: number, pid: number) => {
    window.electron.ipcRenderer.send('set-target-device', { vid, pid })
    setShowDeviceList(false)
  }

  // Auto-scan removed to enforce manual connection
  /*
  useEffect(() => {
    if (deviceStatus === 'disconnected') {
        scanDevices()
    }
  }, [deviceStatus])
  */

  const updateFeature = (
    key: keyof AppState['features'],
    updates: Partial<FeatureConfig>
  ): void => {
    const newState = {
      ...state,
      features: {
        ...state.features,
        [key]: { ...state.features[key], ...updates }
      }
    }
    setState(newState)
    window.electron.ipcRenderer.send('update-config', newState)
  }

  // Wrapper for hotkey updates
  const updateHotkey = (key: keyof AppState['features'], hotkey: string) => {
    updateFeature(key, { hotkey })
  }

  const updateParam = (key: keyof AppState['features'], param: string, value: number): void => {
    const newState = {
      ...state,
      features: {
        ...state.features,
        [key]: {
          ...state.features[key],
          params: { ...state.features[key].params, [param]: value }
        }
      }
    }
    setState(newState)
    window.electron.ipcRenderer.send('update-config', newState)
  }

  const updateMacros = (newMacros: Macro[]) => {
      const newState = { ...state, macros: newMacros }
      setState(newState)
      window.electron.ipcRenderer.send('update-config', newState)
  }

  if (isActivated === null) {
      return <div className="min-h-screen bg-[#050505] flex items-center justify-center"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>
  }

  if (isActivated === false) {
      // @ts-ignore
      return <ActivationScreen onActivate={handleActivation} />
  }

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-200 font-sans select-none pb-20 overflow-x-hidden selection:bg-cyan-500/30 relative">
      
      {/* Intro Overlay */}
      <div className={cn(
          "fixed inset-0 z-[100] bg-[#050505] flex items-center justify-center transition-opacity duration-1000 pointer-events-none",
          introDone ? "opacity-0" : "opacity-100"
      )}>
          <div className="relative">
              <div className="w-32 h-32 rounded-full border-2 border-zinc-800 flex items-center justify-center relative">
                  <div className="absolute inset-0 border-t-2 border-cyan-500 rounded-full animate-spin"></div>
                  <svg className="w-12 h-12 text-zinc-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                  </svg>
              </div>
              <div className="mt-8 text-center">
                  <h2 className="text-2xl font-black text-white tracking-tighter mb-1">NUVURIA</h2>
                  <p className="text-xs text-cyan-500 font-mono tracking-[0.2em] animate-pulse">INICIALIZANDO SISTEMA...</p>
              </div>
          </div>
      </div>

      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto p-6">
        <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-white mb-2">
              Nuvuria <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">el-2111 Software</span>
            </h1>
            <div className="flex items-center gap-3">
              <div className="relative flex h-2.5 w-2.5">
                <span className={cn(
                  "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                  (deviceStatus === 'connected' || deviceStatus === 'fallback') ? "bg-emerald-400" : "bg-rose-400"
                )}></span>
                <span className={cn(
                  "relative inline-flex rounded-full h-2.5 w-2.5",
                  (deviceStatus === 'connected' || deviceStatus === 'fallback') ? "bg-emerald-500" : "bg-rose-500"
                )}></span>
              </div>
              <span className={cn(
                "text-xs font-bold tracking-wider",
                (deviceStatus === 'connected' || deviceStatus === 'fallback') ? "text-emerald-500" : "text-rose-500"
              )}>
                {(deviceStatus === 'connected' || deviceStatus === 'fallback') ? "CONECTADO" : "DESCONECTADO"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-zinc-900/50 backdrop-blur-md p-2 pl-4 rounded-xl border border-white/5 shadow-xl">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Global Master</span>
            <button
              onClick={() => {
                const newState = { ...state, active: !state.active }
                setState(newState)
                window.electron.ipcRenderer.send('update-config', newState)
              }}
              className={cn(
                'px-6 py-2 rounded-lg text-sm font-bold transition-all duration-300 shadow-lg transform active:scale-95',
                state.active
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-emerald-900/20 hover:shadow-emerald-900/40 hover:brightness-110'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              )}
            >
              {state.active ? 'ONLINE' : 'OFFLINE'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Controls (2/3) */}
            <div className="lg:col-span-2 space-y-6">
                
                {/* Device Scanner */}
                <div className="p-1 rounded-2xl bg-gradient-to-b from-white/5 to-white/0 border border-white/5 shadow-2xl">
                  <div className="bg-[#0a0a0a] rounded-xl p-5">
                     <div className="flex justify-between items-center mb-4">
                       <div>
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            Hardware Alvo
                          </h3>
                          <p className="text-xs text-zinc-500 mt-1">
                             {deviceStatus === 'fallback' || deviceStatus === 'connected' ? (
                               <span className="text-emerald-500 flex items-center gap-1">
                                 ✅ Dispositivo conectado e pronto para uso.
                               </span>
                             ) : (
                               "Selecione seu dispositivo de entrada principal para injeção via hardware."
                             )}
                          </p>
                       </div>
                       {deviceStatus === 'disconnected' ? (
                           <div className="flex gap-2">
                               <button 
                                 onClick={() => window.electron.ipcRenderer.send('reconnect-device')} 
                                 className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-lg transition-all border border-emerald-500/20 hover:border-emerald-500/40 animate-pulse"
                               >
                                 RECONECTAR PADRÃO
                               </button>
                               <button 
                                 onClick={scanDevices} 
                                 className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg transition-all border border-white/5 hover:border-white/10"
                               >
                                 LISTAR DISPOSITIVOS
                               </button>
                           </div>
                       ) : (
                           <button 
                             onClick={scanDevices} 
                             className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg transition-all border border-white/5 hover:border-white/10"
                           >
                             ATUALIZAR
                           </button>
                       )}
                     </div>

                     <div className="bg-zinc-950/50 rounded-lg border border-white/5 max-h-48 overflow-y-auto custom-scrollbar">
                        {availableDevices.length === 0 ? (
                          <div className="p-8 text-center text-zinc-600 text-xs font-mono uppercase tracking-widest">
                            Procurando interfaces HID...
                          </div>
                        ) : (
                          <div className="divide-y divide-white/5">
                            {availableDevices.map((d, i) => (
                              <button 
                                key={i} 
                                onClick={() => selectDevice(d.vendorId, d.productId)}
                                className="w-full text-left px-4 py-3 hover:bg-white/5 transition-colors flex items-center justify-between group"
                              >
                                <div>
                                  <div className="text-sm font-bold text-zinc-300 group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                                    {d.product || 'Dispositivo Genérico'}
                                    {d.usagePage === 1 && d.usage === 2 && (
                                       <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded border border-cyan-500/20 font-mono">MOUSE</span>
                                    )}
                                    {d.usagePage === 1 && d.usage === 6 && (
                                       <span className="text-[10px] bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded border border-purple-500/20 font-mono">TECLADO</span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-mono text-zinc-600 mt-0.5 group-hover:text-zinc-500">
                                    VID: {d.vendorId.toString(16).toUpperCase().padStart(4,'0')} | PID: {d.productId.toString(16).toUpperCase().padStart(4,'0')}
                                  </div>
                                </div>
                                <div className="text-xs font-mono text-zinc-700 group-hover:text-cyan-500 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                  CONECTAR_
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                     </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Double Click (F1) */}
                  <FeatureCard
                    title="Disparo Duplo (Burst)"
                    shortcut={state.features.double.hotkey}
                    onShortcutChange={(k) => updateHotkey('double', k)}
                    description="Converte um clique em disparo duplo."
                    enabled={state.features.double.enabled}
                    onToggle={() => updateFeature('double', { enabled: !state.features.double.enabled })}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="space-y-1.5">
                          <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                            <span>Delay do Burst</span>
                            <div className="flex items-center gap-1">
                                <input 
                                    type="number" 
                                    value={state.features.double.params.delay} 
                                    onChange={(e) => updateParam('double', 'delay', parseInt(e.target.value))}
                                    className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-cyan-500">ms</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="10"
                            max="500"
                            step="1"
                            value={state.features.double.params.delay}
                            onChange={(e) => updateParam('double', 'delay', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                         />
                       </div>

                       <div className="space-y-1.5 mt-4">
                        <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                         <span>Delay entre Pings</span>
                         <div className="flex items-center gap-1">
                             <input 
                                 type="number" 
                                 value={state.features.scroll.params.pingDelay || 50} 
                                 onChange={(e) => updateParam('scroll', 'pingDelay', parseInt(e.target.value))}
                                 className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                             />
                             <span className="text-cyan-500">ms</span>
                         </div>
                       </div>
                       <input
                           type="range"
                           min="10"
                           max="500"
                           step="10"
                           value={state.features.scroll.params.pingDelay || 50}
                           onChange={(e) => updateParam('scroll', 'pingDelay', parseInt(e.target.value))}
                           className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                         />
                       </div>
 
                        <div className="text-[11px] text-zinc-400 leading-relaxed space-y-2 border-t border-white/5 pt-2 mt-1">
                          <p><strong className="text-zinc-300">Como funciona:</strong> Detecta o Clique Esquerdo, solta instantaneamente, e envia um segundo clique após o delay configurado.</p>
                          <p><strong className="text-zinc-300">Delay:</strong> Valores baixos são mais rápidos mas podem ser bloqueados por jogos. Use 50ms+ para confiabilidade.</p>
                      </div>
                    </div>
                  </FeatureCard>

                  {/* Rapid Fire (F4) */}
                  <FeatureCard
                    title="Tiro Rápido (Auto Shot)"
                    shortcut={state.features.rapidfire.hotkey}
                    onShortcutChange={(k) => updateHotkey('rapidfire', k)}
                    description="Transforma armas semi-automáticas em automáticas."
                    enabled={state.features.rapidfire.enabled}
                    onToggle={() => updateFeature('rapidfire', { enabled: !state.features.rapidfire.enabled })}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="space-y-1.5">
                          <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                            <span>Velocidade de Disparo</span>
                            <div className="flex items-center gap-1">
                                <input 
                                    type="number" 
                                    value={state.features.rapidfire.params.delay} 
                                    onChange={(e) => updateParam('rapidfire', 'delay', parseInt(e.target.value))}
                                    className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-cyan-500">ms</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="10"
                            max="500"
                            step="1"
                            value={state.features.rapidfire.params.delay}
                            onChange={(e) => updateParam('rapidfire', 'delay', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                          />
                      </div>
                      
                      <div className="space-y-1.5">
                          <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                            <span>Disparos por Clique</span>
                            <div className="flex items-center gap-1">
                                <input 
                                    type="number" 
                                    value={state.features.rapidfire.params.shots || 10} 
                                    onChange={(e) => updateParam('rapidfire', 'shots', parseInt(e.target.value))}
                                    className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-cyan-500">tiros</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="60"
                            step="1"
                            value={state.features.rapidfire.params.shots || 10}
                            onChange={(e) => updateParam('rapidfire', 'shots', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                          />
                      </div>

                      <div className="text-[11px] text-zinc-400 leading-relaxed space-y-2 border-t border-white/5 pt-2 mt-1">
                          <p><strong className="text-zinc-300">Como funciona:</strong> Um clique dispara exatamente X tiros. Cliques adicionais durante a rajada são ignorados.</p>
                          <p><strong className="text-zinc-300">Cooldown:</strong> Após a rajada, há um bloqueio de 2 segundos antes de poder atirar novamente.</p>
                          <p><strong className="text-zinc-300">Dica:</strong> Configure a quantidade exata para o recuo da sua arma.</p>
                      </div>
                    </div>
                  </FeatureCard>

                  {/* Right Button Shooter (F5) */}
                  <FeatureCard
                    title="Macro de Tiro Direito"
                    shortcut={state.features.rightshooter.hotkey}
                    onShortcutChange={(k) => updateHotkey('rightshooter', k)}
                    description="Ao clicar com o Direito, dispara X cliques Esquerdos."
                    enabled={state.features.rightshooter.enabled}
                    onToggle={() => updateFeature('rightshooter', { enabled: !state.features.rightshooter.enabled })}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="space-y-1.5">
                          <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                            <span>Quantidade de Tiros</span>
                            <div className="flex items-center gap-1">
                                <input 
                                    type="number" 
                                    value={state.features.rightshooter.params.shots} 
                                    onChange={(e) => updateParam('rightshooter', 'shots', parseInt(e.target.value))}
                                    className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-cyan-500">clicks</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="60"
                            step="1"
                            value={state.features.rightshooter.params.shots}
                            onChange={(e) => updateParam('rightshooter', 'shots', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                          />
                      </div>
                      
                      <div className="space-y-1.5">
                          <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                            <span>Delay entre Tiros</span>
                            <div className="flex items-center gap-1">
                                <input 
                                    type="number" 
                                    value={state.features.rightshooter.params.delay} 
                                    onChange={(e) => updateParam('rightshooter', 'delay', parseInt(e.target.value))}
                                    className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-cyan-500">ms</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="10"
                            max="200"
                            step="1"
                            value={state.features.rightshooter.params.delay}
                            onChange={(e) => updateParam('rightshooter', 'delay', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                          />
                      </div>

                      <div className="text-[11px] text-zinc-400 leading-relaxed space-y-2 border-t border-white/5 pt-2 mt-1">
                          <p><strong className="text-zinc-300">Como funciona:</strong> Um clique no botão Direito aciona automaticamente uma sequência de cliques Esquerdos.</p>
                          <p><strong className="text-yellow-500">Atenção:</strong> Ative a mira para "Segurar" e não "Alternar" no jogo, senão essa macro pode atrapalhar.</p>
                      </div>
                    </div>
                  </FeatureCard>

                  {/* Auto Ping (F3) */}
                  <FeatureCard
                    title="Auto Ping"
                    shortcut={state.features.scroll.hotkey}
                    onShortcutChange={(k) => updateHotkey('scroll', k)}
                    description="Ping Inteligente: Marca inimigos automaticamente."
                    enabled={state.features.scroll.enabled}
                    onToggle={() => updateFeature('scroll', { enabled: !state.features.scroll.enabled })}
                  >
                    <div className="space-y-1.5">
                       <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                        <span>Marcar a cada</span>
                        <div className="flex items-center gap-1">
                            <input 
                                type="number" 
                                value={state.features.scroll.params.interval} 
                                onChange={(e) => updateParam('scroll', 'interval', parseInt(e.target.value))}
                                className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                            />
                            <span className="text-cyan-500">tiros</span>
                        </div>
                      </div>
                      <input
                          type="range"
                          min="1"
                          max="20"
                          step="1"
                          value={state.features.scroll.params.interval}
                          onChange={(e) => updateParam('scroll', 'interval', parseInt(e.target.value))}
                          className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                        />
                      
                      <div className="space-y-1.5 mt-4">
                       <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                        <span>Quantidade de Pings</span>
                        <div className="flex items-center gap-1">
                            <input 
                                type="number" 
                                value={state.features.scroll.params.pings || 1} 
                                onChange={(e) => updateParam('scroll', 'pings', parseInt(e.target.value))}
                                className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                            />
                            <span className="text-cyan-500">clicks</span>
                        </div>
                      </div>
                      <input
                          type="range"
                          min="1"
                          max="5"
                          step="1"
                          value={state.features.scroll.params.pings || 1}
                          onChange={(e) => updateParam('scroll', 'pings', parseInt(e.target.value))}
                          className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                        />
                      </div>

                      <div className="space-y-1.5 mt-4">
                       <div className="flex justify-between text-xs uppercase font-bold text-zinc-500 tracking-wider">
                        <span>Delay entre Pings</span>
                        <div className="flex items-center gap-1">
                            <input 
                                type="number" 
                                value={state.features.scroll.params.pingDelay || 50} 
                                onChange={(e) => updateParam('scroll', 'pingDelay', parseInt(e.target.value))}
                                className="w-12 bg-zinc-800 text-cyan-500 text-right rounded px-1 outline-none focus:ring-1 focus:ring-cyan-500"
                            />
                            <span className="text-cyan-500">ms</span>
                        </div>
                      </div>
                      <input
                          type="range"
                          min="10"
                          max="500"
                          step="10"
                          value={state.features.scroll.params.pingDelay || 50}
                          onChange={(e) => updateParam('scroll', 'pingDelay', parseInt(e.target.value))}
                          className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                        />
                      </div>

                      <div className="text-[11px] text-zinc-400 leading-relaxed space-y-2 border-t border-white/5 pt-2 mt-1">
                          <p><strong className="text-zinc-300">Como funciona:</strong> A cada X tiros (configurável), envia automaticamente um Clique do Meio (Ping).</p>
                          <p><strong className="text-zinc-300">Nota:</strong> Útil para marcar a posição do inimigo para o time enquanto atira.</p>
                      </div>

                      <div className="pt-2 mt-2 border-t border-white/5">
                           <label className="block text-xs uppercase font-bold text-zinc-500 mb-2">Ativar ao usar:</label>
                           <div className="grid grid-cols-3 gap-2">
                               <button 
                                   onClick={() => updateFeature('scroll', { triggerButton: 'left' })}
                                   className={cn(
                                       "px-2 py-1.5 text-[10px] font-bold uppercase rounded border transition-all",
                                       (state.features.scroll.triggerButton || 'left') === 'left' 
                                           ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                                           : "bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-700"
                                   )}
                               >
                                   Esq.
                               </button>
                               <button 
                                   onClick={() => updateFeature('scroll', { triggerButton: 'right' })}
                                   className={cn(
                                       "px-2 py-1.5 text-[10px] font-bold uppercase rounded border transition-all",
                                       state.features.scroll.triggerButton === 'right' 
                                           ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                                           : "bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-700"
                                   )}
                               >
                                   Dir.
                               </button>
                               <button 
                                   onClick={() => updateFeature('scroll', { triggerButton: 'middle' })}
                                   className={cn(
                                       "px-2 py-1.5 text-[10px] font-bold uppercase rounded border transition-all",
                                       state.features.scroll.triggerButton === 'middle' 
                                           ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                                           : "bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-700"
                                   )}
                               >
                                   Meio
                               </button>
                           </div>
                      </div>
                    </div>
                  </FeatureCard>

                  {/* Overlay Settings */}
                  <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/10 transition-colors group">
                       <div className="flex justify-between items-start mb-4">
                         <div>
                           <h3 className="text-lg font-bold text-zinc-300 group-hover:text-white transition-colors">Sobreposição (HUD)</h3>
                           <p className="text-xs text-zinc-500 mt-1">Status dos macros na tela do jogo</p>
                         </div>
                         <div className="flex items-center gap-2">
                             <div className={cn("w-2 h-2 rounded-full", overlayConfig.enabled ? "bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]" : "bg-zinc-700")} />
                             <button 
                                onClick={() => updateOverlayConfig({ enabled: !overlayConfig.enabled })}
                                className={cn(
                                    "w-10 h-5 rounded-full relative transition-colors duration-300",
                                    overlayConfig.enabled ? "bg-cyan-500/20" : "bg-zinc-800"
                                )}
                             >
                                <div className={cn(
                                    "absolute top-1 left-1 w-3 h-3 rounded-full bg-current transition-transform duration-300",
                                    overlayConfig.enabled ? "translate-x-5 text-cyan-400" : "translate-x-0 text-zinc-500"
                                )} />
                             </button>
                         </div>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-4">
                           {/* Left Column: Settings */}
                           <div className="space-y-4">
                               {/* Position Grid */}
                               <div>
                                   <div className="text-[10px] font-bold uppercase text-zinc-500 mb-2 tracking-wider">Posição na Tela</div>
                                   <div className="grid grid-cols-2 gap-2">
                                       {[
                                           { id: 'top-left', label: 'Superior Esq.' },
                                           { id: 'top-right', label: 'Superior Dir.' },
                                           { id: 'bottom-left', label: 'Inferior Esq.' },
                                           { id: 'bottom-right', label: 'Inferior Dir.' }
                                       ].map((pos) => (
                                           <button
                                               key={pos.id}
                                               onClick={() => updateOverlayConfig({ position: pos.id as any })}
                                               className={cn(
                                                   "py-1.5 px-2 rounded border text-[10px] font-mono transition-all",
                                                   overlayConfig.position === pos.id
                                                     ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                                                     : "bg-zinc-800/50 border-white/5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
                                               )}
                                           >
                                               {pos.label}
                                           </button>
                                       ))}
                                   </div>
                               </div>

                               {/* Opacity Slider */}
                               <div>
                                   <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500 mb-1 tracking-wider">
                                       <span>Opacidade</span>
                                       <span className="text-cyan-500">{Math.round(overlayConfig.opacity * 100)}%</span>
                                   </div>
                                   <input
                                        type="range"
                                        min="10"
                                        max="100"
                                        step="5"
                                        value={overlayConfig.opacity * 100}
                                        onChange={(e) => updateOverlayConfig({ opacity: parseInt(e.target.value) / 100 })}
                                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400 transition-all"
                                   />
                               </div>
                           </div>

                           {/* Right Column: Visibility List */}
                           <div className="border-l border-white/5 pl-4">
                               <div className="text-[10px] font-bold uppercase text-zinc-500 mb-2 tracking-wider flex justify-between items-center">
                                   <span>Itens Visíveis</span>
                                   <span className="text-zinc-600">{4 + state.macros.length}</span>
                               </div>
                               
                               <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
                                   {/* System Features */}
                                   {[
                                       { id: 'double', name: 'Double Click' },
                                       { id: 'rapidfire', name: 'Rapid Fire' },
                                       { id: 'rightshooter', name: 'Right Macro' },
                                       { id: 'scroll', name: 'Auto Ping' }
                                   ].map(feat => (
                                       <div key={feat.id} className="flex items-center justify-between p-2 rounded bg-zinc-800/30 border border-white/5 hover:border-white/10 transition-colors group/item">
                                           <div className="flex items-center gap-2 truncate flex-1 pr-2">
                                               <span className="text-[10px] font-bold px-1 py-0.5 rounded bg-zinc-700/50 text-zinc-500 border border-white/5">SYS</span>
                                               <span className="text-xs text-zinc-400 group-hover/item:text-zinc-200 transition-colors truncate" title={feat.name}>{feat.name}</span>
                                           </div>
                                           <button
                                               onClick={() => updateFeature(feat.id as any, { showInOverlay: !(state.features[feat.id].showInOverlay ?? true) })}
                                               className={cn(
                                                   "w-7 h-3.5 rounded-full relative transition-colors flex-shrink-0",
                                                   (state.features[feat.id].showInOverlay ?? true) ? "bg-cyan-500/20" : "bg-zinc-700"
                                               )}
                                               title={(state.features[feat.id].showInOverlay ?? true) ? "Ocultar da HUD" : "Mostrar na HUD"}
                                           >
                                               <span className={cn(
                                                   "absolute top-0.5 left-0.5 w-2.5 h-2.5 rounded-full transition-transform",
                                                   (state.features[feat.id].showInOverlay ?? true) ? "translate-x-3.5 bg-cyan-400" : "translate-x-0 bg-zinc-500"
                                               )} />
                                           </button>
                                       </div>
                                   ))}

                                   {/* User Macros */}
                                   {state.macros.map(m => (
                                       <div key={m.id} className="flex items-center justify-between p-2 rounded bg-zinc-800/30 border border-white/5 hover:border-white/10 transition-colors group/item">
                                            <div className="flex items-center gap-2 truncate flex-1 pr-2">
                                               <span className="text-xs text-zinc-400 group-hover/item:text-zinc-200 transition-colors truncate" title={m.name}>{m.name}</span>
                                           </div>
                                           <button
                                               onClick={() => {
                                                   const newMacros = state.macros.map(mac => 
                                                       mac.id === m.id ? { ...mac, showInOverlay: !(mac.showInOverlay ?? true) } : mac
                                                   )
                                                   updateMacros(newMacros)
                                               }}
                                               className={cn(
                                                   "w-7 h-3.5 rounded-full relative transition-colors flex-shrink-0",
                                                   (m.showInOverlay ?? true) ? "bg-cyan-500/20" : "bg-zinc-700"
                                               )}
                                               title={(m.showInOverlay ?? true) ? "Ocultar da HUD" : "Mostrar na HUD"}
                                           >
                                               <span className={cn(
                                                   "absolute top-0.5 left-0.5 w-2.5 h-2.5 rounded-full transition-transform",
                                                   (m.showInOverlay ?? true) ? "translate-x-3.5 bg-cyan-400" : "translate-x-0 bg-zinc-500"
                                               )} />
                                           </button>
                                       </div>
                                   ))}
                               </div>
                           </div>
                       </div>
                  </div>
                  
                  {/* System Settings Group */}
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
                    <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/10 transition-colors group">
                       <div className="flex justify-between items-start mb-4">
                         <div>
                           <h3 className="text-lg font-bold text-zinc-300 group-hover:text-white transition-colors">Sensibilidade</h3>
                           <p className="text-xs text-zinc-500 mt-1">Balística do ponteiro do sistema</p>
                         </div>
                         <div className="px-2 py-1 rounded bg-zinc-800 text-[10px] font-bold text-zinc-500 border border-white/5">SYS</div>
                       </div>
                       <button 
                         onClick={() => window.electron.ipcRenderer.send('open-mouse-settings')}
                         className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 border border-white/5 hover:border-white/20"
                       >
                         <span>Abrir Configurações do Windows</span>
                       </button>
                    </div>

                    <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/10 transition-colors group">
                       <div className="flex justify-between items-start mb-4">
                         <div>
                           <h3 className="text-lg font-bold text-zinc-300 group-hover:text-white transition-colors">Visual do Cursor</h3>
                           <p className="text-xs text-zinc-500 mt-1">Personalização de cor e tamanho</p>
                         </div>
                         <div className="px-2 py-1 rounded bg-zinc-800 text-[10px] font-bold text-zinc-500 border border-white/5">SYS</div>
                       </div>
                       <button 
                         onClick={() => window.electron.ipcRenderer.send('open-cursor-settings')}
                         className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 border border-white/5 hover:border-white/20"
                       >
                         <span>Abrir Configurações de Cursor</span>
                       </button>
                    </div>
                  </div>

                  {/* Macros Manager */}
                  <div className="md:col-span-2 bg-zinc-900/40 border border-white/5 rounded-2xl p-6">
                      <MacroManager macros={state.macros} onUpdate={updateMacros} />
                      
                      {/* Tutorial Section */}
                      <div className="mt-6 pt-6 border-t border-white/5">
                          <h4 className="text-sm font-bold text-zinc-400 mb-3 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Guia Rápido de Macros
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-500">
                              <div className="bg-zinc-950/30 p-3 rounded border border-white/5">
                                  <strong className="text-zinc-300 block mb-1">1. Lógica do Gatilho</strong>
                                  Quando você pressiona o botão escolhido (ex: Botão do Meio), o sistema bloqueia a ação padrão do mouse e executa sua sequência personalizada.
                              </div>
                              <div className="bg-zinc-950/30 p-3 rounded border border-white/5">
                                  <strong className="text-zinc-300 block mb-1">2. Sequenciamento</strong>
                                  As ações são executadas de cima para baixo. Use "Delay" entre cliques para garantir que jogos/programas registrem os inputs corretamente.
                              </div>
                              <div className="bg-zinc-950/30 p-3 rounded border border-white/5">
                                  <strong className="text-zinc-300 block mb-1">3. Modos de Ação</strong>
                                  <span className="block">• Clique: Pressiona e solta rapidamente.</span>
                                  <span className="block">• Down/Up: Útil para segurar botões (ex: carregar ataque).</span>
                              </div>
                              <div className="bg-zinc-950/30 p-3 rounded border border-white/5">
                                  <strong className="text-zinc-300 block mb-1">4. Repetições (Loop)</strong>
                                  Define quantas vezes a sequência inteira será executada a cada acionamento do gatilho.
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* Click Tester Area */}
                  <div className="md:col-span-2">
                      <ClickTester />
                  </div>
                </div>
            </div>

            {/* Right Column: Vertical Image (1/3) */}
            <div className="lg:col-span-1">
               <div className="sticky top-6">
                 <div className="h-[600px] bg-zinc-900/30 rounded-3xl border border-white/5 relative overflow-hidden group flex items-center justify-center">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#050505]/80 z-10 pointer-events-none"></div>
                    <img 
                      src="mouse.png" 
                      alt="Nuvuria Mouse Vertical" 
                      className="w-full h-full object-contain p-2 z-0 transition-transform duration-700 group-hover:scale-105"
                      onError={(e) => {
                         e.currentTarget.style.display = 'none';
                         e.currentTarget.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                    <div className="text-center z-10 opacity-50 hidden absolute">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 mx-auto mb-4 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                        </svg>
                        <p className="text-sm font-mono text-zinc-500 uppercase tracking-widest">Nuvuria Vertical</p>
                    </div>
                 </div>
                 
                 <div className="mt-6 p-4 rounded-xl bg-zinc-900/50 border border-white/5 backdrop-blur text-center">
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-1">Status do Sistema</p>
                    <div className="flex items-center justify-center gap-2 text-emerald-500 font-mono text-xs">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        FUNCIONANDO CORRETAMENTE
                    </div>
                 </div>
               </div>
            </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/5 flex justify-between items-center text-[10px] text-zinc-600 font-mono">
           <span>VERSÃO V2.0.0-PLUG-AND-PLAY</span>
           <span className="flex items-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-zinc-700 animate-pulse"></span>
             SISTEMA OPERACIONAL
           </span>
        </div>
      </div>
    </div>
  )
}

export default App
