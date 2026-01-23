import HID from 'node-hid'
import koffi from 'koffi'

// --- Win32 API (Koffi) ---
const user32 = koffi.load('user32.dll')

const GetAsyncKeyState = user32.func('short GetAsyncKeyState(int vKey)')
const mouse_event = user32.func('void mouse_event(uint32 dwFlags, uint32 dx, uint32 dy, uint32 dwData, ulong dwExtraInfo)')

const VK_LBUTTON = 0x01
const VK_RBUTTON = 0x02
const VK_MBUTTON = 0x04

const MOUSEEVENTF_LEFTDOWN = 0x0002
const MOUSEEVENTF_LEFTUP = 0x0004
const MOUSEEVENTF_MIDDLEDOWN = 0x0020
const MOUSEEVENTF_MIDDLEUP = 0x0040

// --- Types ---
type FeatureConfig = {
  enabled: boolean
  params: Record<string, number>
  hotkey: string
}

type AppState = {
  active: boolean
  features: {
    scroll: FeatureConfig
    double: FeatureConfig
    rapidfire: FeatureConfig
    rightshooter: FeatureConfig
  }
}

// --- Win32 API Stub (Safe Mode) ---
// Koffi enabled

// Helpers
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
}

function randomDelay(): number {
    return Math.floor(Math.random() * 30) + 20
}

async function sendClick(downFlag: number, upFlag: number): Promise<void> {
  sendMouse(downFlag)
  await sleep(randomDelay())
  sendMouse(upFlag)
}

function sendMouse(flags: number): void {
  try {
      mouse_event(flags, 0, 0, 0, 0)
  } catch (e) {
      console.error('Failed to send mouse event:', e)
  }
}

// --- Engine State ---
export type DeviceStatus = 'connected' | 'fallback' | 'disconnected'
let onStatusChange: ((status: DeviceStatus) => void) | null = null

let currentState: AppState = {
  active: true,
  features: {
    scroll: { enabled: false, params: { interval: 4 }, hotkey: 'F3' },
    double: { enabled: false, params: { delay: 50 }, hotkey: 'F1' },
    rapidfire: { enabled: false, params: { delay: 100, shots: 10 }, hotkey: 'F4' },
    rightshooter: { enabled: false, params: { shots: 3, delay: 50 }, hotkey: 'F5' }
  }
}

let device: HID.HID | null = null

// --- Logic ---

function triggerFire(): void {
  sendClick(MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP)
  
  if (currentState.features.scroll.enabled) {
    scrollClickCounter++
    const interval = currentState.features.scroll.params.interval || 4
    if (scrollClickCounter >= interval) {
       scrollClickCounter = 0
       setTimeout(() => {
          sendClick(MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP)
       }, 50)
    }
  }
}

function handleLeftDown(): void {
  if (!currentState.active) return

  if (currentState.features.rapidfire.enabled) {
      if (isRapidFiring || rapidFireCooldown) return

      const burstCount = currentState.features.rapidfire.params.shots || 10
      rapidFireShotsPending = burstCount
      
      isRapidFiring = true
      const delay = currentState.features.rapidfire.params.delay || 100
      
      triggerFire()
      rapidFireShotsPending--
      
      rapidFireInterval = setInterval(() => {
          if (!currentState.features.rapidfire.enabled || rapidFireShotsPending <= 0) {
              isRapidFiring = false
              rapidFireShotsPending = 0
              if (rapidFireInterval) clearInterval(rapidFireInterval)
              
              rapidFireCooldown = true
              setTimeout(() => {
                  rapidFireCooldown = false
              }, 2000)
              
              return
          }
          
          triggerFire()
          rapidFireShotsPending--
          
      }, delay)

      return
  }

  if (currentState.features.double.enabled) {
      const now = Date.now()
      if (now - lastBurstTime < 150) return
      lastBurstTime = now

      const delay = currentState.features.double.params.delay
      isBursting = true
      
      setTimeout(async () => {
          try {
            sendMouse(MOUSEEVENTF_LEFTUP)
            await sleep(50)
            sendMouse(MOUSEEVENTF_LEFTDOWN)
            await sleep(randomDelay() + 20)
            sendMouse(MOUSEEVENTF_LEFTUP)
            
            if (currentState.features.scroll.enabled) scrollClickCounter++

          } finally {
            setTimeout(() => { isBursting = false }, 50)
          }
      }, delay)
  }

  if (currentState.features.scroll.enabled) {
    scrollClickCounter++
    const interval = currentState.features.scroll.params.interval || 4
    if (scrollClickCounter >= interval) {
       scrollClickCounter = 0
       setTimeout(() => {
          sendClick(MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP)
       }, 50)
    }
  }
}

function handleLeftUp(): void {
}

let rightShooterInterval: NodeJS.Timeout | null = null

function handleRightDown(): void {
  if (!currentState.active) return
  
  if (currentState.features.rightshooter.enabled) {
      if (rightShooterInterval) clearInterval(rightShooterInterval)

      const shots = currentState.features.rightshooter.params.shots || 3
      const delay = currentState.features.rightshooter.params.delay || 50
      
      let count = 0
      
      rightShooterInterval = setInterval(() => {
          if (!currentState.features.rightshooter.enabled) {
              if (rightShooterInterval) clearInterval(rightShooterInterval)
              return
          }

          if (count >= shots) {
              if (rightShooterInterval) clearInterval(rightShooterInterval)
              rightShooterInterval = null
              return
          }
          
          sendClick(MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP)
          count++
          
          if (currentState.features.scroll.enabled) scrollClickCounter++

      }, delay)
  }
}

function stopFeature(feature: 'scroll' | 'double' | 'rapidfire' | 'rightshooter'): void {
    if (feature === 'rapidfire') {
        isRapidFiring = false
        rapidFireShotsPending = 0
        rapidFireCooldown = false
        if (rapidFireInterval) {
            clearInterval(rapidFireInterval)
            rapidFireInterval = null
        }
    }
    
    if (feature === 'rightshooter') {
        if (rightShooterInterval) {
            clearInterval(rightShooterInterval)
            rightShooterInterval = null
        }
    }
    
    if (feature === 'scroll') {
        scrollClickCounter = 0
    }
}

export function toggleFeature(feature: 'scroll' | 'master' | 'double' | 'rapidfire' | 'rightshooter'): void {
  process.stdout.write('\x07') 

  if (feature === 'master') {
    currentState.active = !currentState.active
    if (!currentState.active) {
        stopFeature('rapidfire')
        stopFeature('rightshooter')
        stopFeature('scroll')
        stopFeature('double')
    }
  } else {
    currentState.features[feature].enabled = !currentState.features[feature].enabled
    if (!currentState.features[feature].enabled) {
        stopFeature(feature)
    }
  }
}

export function getEngineState(): AppState {
    return currentState
}

export function updateEngineConfig(state: AppState): void {
  if (currentState.features.rapidfire.enabled && !state.features.rapidfire.enabled) stopFeature('rapidfire')
  if (currentState.features.rightshooter.enabled && !state.features.rightshooter.enabled) stopFeature('rightshooter')
  if (currentState.features.scroll.enabled && !state.features.scroll.enabled) stopFeature('scroll')
  
  currentState = state
}

function handleMiddleDown(): void {}
function handleMiddleUp(): void {}

// --- Device Connection ---

let currentVID = 0x10c4
let currentPID = 0x0005

export type DeviceInfo = {
  vendorId: number
  productId: number
  manufacturer?: string
  product?: string
  path?: string
  usage?: number
  usagePage?: number
}

export function listHidDevices(): DeviceInfo[] {
  try {
    const devices = HID.devices()
    console.log(`[HID] Total devices found: ${devices.length}`)
    
    // Debug log for target device presence
    const target = devices.find(d => d.vendorId === 0x10c4 && d.productId === 0x0005)
    if (target) {
        console.log(`[HID] Target device physically present at: ${target.path}`)
        console.log(`[HID] Target UsagePage: ${target.usagePage} Usage: ${target.usage}`)
    } else {
        console.log('[HID] Target device NOT found in raw list.')
    }

    return devices
      .filter((d) => {
        // Always include our target device regardless of usage
        if (d.vendorId === 0x10c4 && d.productId === 0x0005) return true
        
        return d.usagePage === 0x01 && (d.usage === 0x02 || d.usage === 0x01)
      })
      .map((d) => {
        let productName = d.product
        if (d.vendorId === 0x10c4 && d.productId === 0x0005) {
            productName = `Nuvuria EL-2111 (Usage: ${d.usage})`
        }

        return {
          vendorId: d.vendorId,
          productId: d.productId,
          manufacturer: d.manufacturer,
          product: productName,
          path: d.path,
          usage: d.usage,
          usagePage: d.usagePage
        }
      })
  } catch (e) {
    console.error('Error listing devices:', e)
    return []
  }
}

export function setTargetDevice(vid: number, pid: number): void {
  console.log(`Setting target device to VID: ${vid.toString(16)} PID: ${pid.toString(16)}`)
  currentVID = vid
  currentPID = pid
  
  if (device) {
    try { device.close() } catch {}
    device = null
  }
  tryConnectDevice()
}

function tryConnectDevice(): void {
  try {
    const devices = HID.devices()
    // Filter for our specific Vendor/Product
    // Prioritize the actual Mouse interface (Usage Page 1, Usage 2)
    let target = devices.find((d) => d.vendorId === currentVID && d.productId === currentPID && d.usagePage === 0x01 && d.usage === 0x02)
    
    // Fallback: Try any matching VID/PID if specific interface not found (some drivers might hide usage info)
    if (!target) {
        target = devices.find((d) => d.vendorId === currentVID && d.productId === currentPID)
    }

    if (target) {
      console.log('[HID] Target Found:', target.path, `(Usage: ${target.usage}, Page: ${target.usagePage})`)
    } else {
      // Log failure to find target for debugging
      const candidates = devices.filter(d => d.vendorId === currentVID)
      if (candidates.length > 0) {
        console.warn('[HID] Found matching VID but mismatching PID or filters:', candidates)
      }
    }

    if (target && target.path) {
      if (device) return

      console.log('Target device found:', target.path)
      try {
        device = new HID.HID(target.path)
        console.log('[HID] Connection successful')
        if (onStatusChange) onStatusChange('connected')

        device.on('data', (data: Buffer) => {
          const buttons = data[0]
          const left = (buttons & 0x01) > 0
          const right = (buttons & 0x02) > 0
          const middle = (buttons & 0x04) > 0

          updateButtonState(left, right, middle)
        })

        device.on('error', (err) => {
          // Ignorar erro de leitura se for restrição do SO (Modo Fallback)
          if (err.message && err.message.includes('could not read from HID device')) {
             console.warn('[HID] Leitura bloqueada pelo Windows (Modo Fallback ativado).')
             if (onStatusChange) onStatusChange('fallback')
             startPolling()
             return
          }

          console.error('Device error (HID read failed).', err)
          if (device) {
            try { device.close() } catch {}
            device = null
          }
          if (onStatusChange) onStatusChange('disconnected')
        })
      } catch (err) {
        console.error('[HID] Failed to open device:', err)
        if (onStatusChange) onStatusChange('disconnected')
      }
    }
  } catch (e) {
    console.error('Failed to connect to HID.', e)
    if (onStatusChange) onStatusChange('disconnected')
  }
}

// State tracker for raw HID
let lastLeft = false
let lastRight = false
let lastMiddle = false
let lastBurstTime = 0
let isBursting = false
let isRapidFiring = false
let rapidFireShotsPending = 0
let rapidFireInterval: NodeJS.Timeout | null = null
let rapidFireCooldown = false
let scrollClickCounter = 0

function updateButtonState(left: boolean, right: boolean, middle: boolean): void {
  if (isBursting) return

  if (left && !lastLeft) handleLeftDown()
  if (!left && lastLeft) handleLeftUp()
  
  if (right && !lastRight) handleRightDown()

  if (middle && !lastMiddle) handleMiddleDown()
  if (!middle && lastMiddle) handleMiddleUp()

  lastLeft = left
  lastRight = right
  lastMiddle = middle
}

// --- Polling Fallback ---

let pollingInterval: NodeJS.Timeout | null = null

export function startPolling(): void {
    if (pollingInterval) return
    console.log('[Polling] Iniciando detecção global de cliques...')
    
    pollingInterval = setInterval(() => {
        try {
            // Check Left Button (0x01)
            // Bit 15 set means key is down
            const lBtn = GetAsyncKeyState(VK_LBUTTON)
            const leftDown = (lBtn & 0x8000) !== 0

            // Check Right Button (0x02)
            const rBtn = GetAsyncKeyState(VK_RBUTTON)
            const rightDown = (rBtn & 0x8000) !== 0
            
            // Check Middle Button (0x04)
            const mBtn = GetAsyncKeyState(VK_MBUTTON)
            const middleDown = (mBtn & 0x8000) !== 0

            updateButtonState(leftDown, rightDown, middleDown)

        } catch (e) {
            console.error('[Polling] Error reading mouse state:', e)
            stopPolling()
        }
    }, 10) // 10ms polling rate (100Hz)
}

export function stopPolling(): void {
    if (pollingInterval) {
        clearInterval(pollingInterval)
        pollingInterval = null
    }
}

export function initEngine(statusCallback: (status: DeviceStatus) => void): void {
  onStatusChange = statusCallback
  // tryConnectDevice() <--- Removed auto-connect per user request

  if (device) {
     statusCallback('connected')
  } else {
     statusCallback('disconnected')
  }

  setInterval(checkDevicePresence, 2000)
}

function checkDevicePresence(): void {
  if (device) {
      try {
        const devices = HID.devices()
        const targetExists = devices.some(d => d.vendorId === currentVID && d.productId === currentPID)
        
        if (!targetExists) {
             console.log('Device unplugged.')
             try { device.close() } catch {}
             device = null
             if (onStatusChange) onStatusChange('disconnected')
        }
      } catch (e) {
          console.error('Presence check failed', e)
      }
  }
}
