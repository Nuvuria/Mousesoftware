import { useState } from 'react'
import { twMerge } from 'tailwind-merge'
import clsx from 'clsx'

function cn(...inputs: (string | undefined | null | false)[]): string {
  return twMerge(clsx(inputs))
}

export function ActivationScreen({ onActivate }: { onActivate: (key: string) => Promise<{ success: boolean; message?: string }> }) {
  const [key, setKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!key.trim()) return

    setLoading(true)
    setError(null)

    try {
      const res = await onActivate(key.trim())
      if (!res.success) {
        setError(res.message || 'Chave inválida ou erro de conexão.')
      }
    } catch (err) {
      setError('Erro ao conectar ao servidor de ativação.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 select-none font-sans text-zinc-200">
      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-zinc-800 rounded-full mx-auto flex items-center justify-center mb-4 border border-white/5 shadow-lg relative group">
            <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-lg group-hover:bg-cyan-500/30 transition-all"></div>
            <svg className="w-8 h-8 text-cyan-400 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mb-2">Ativação Necessária</h1>
          <p className="text-zinc-500 text-sm">Insira sua chave de licença para desbloquear o <span className="text-cyan-400 font-bold">Nuvuria EL-2111</span>.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 ml-1">License Key</label>
            <input 
              type="text" 
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="NUV-XXXX-XXXX-XXXX"
              className="w-full bg-zinc-950/50 border border-white/10 rounded-xl px-4 py-3 text-center font-mono text-lg tracking-wider text-white placeholder-zinc-700 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all uppercase"
            />
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 text-center">
              <p className="text-xs text-rose-400 font-medium flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </p>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading || key.length < 10}
            className={cn(
              "w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 shadow-lg relative overflow-hidden group",
              loading || key.length < 10
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-cyan-900/20 hover:shadow-cyan-900/40 hover:scale-[1.02]"
            )}
          >
            {loading ? (
               <span className="flex items-center justify-center gap-2">
                 <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                 VALIDANDO...
               </span>
            ) : (
               "ATIVAR SOFTWARE"
            )}
          </button>
        </form>
        
        <div className="mt-8 text-center">
           <p className="text-[10px] text-zinc-600">Não tem uma chave? <a href="#" className="text-zinc-500 hover:text-cyan-400 transition-colors underline decoration-zinc-700">Adquira aqui</a></p>
        </div>
      </div>
    </div>
  )
}
