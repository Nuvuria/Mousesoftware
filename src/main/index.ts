import { app, shell, BrowserWindow, ipcMain, globalShortcut, Tray, Menu, nativeImage, screen } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { initEngine, updateEngineConfig, listHidDevices, setTargetDevice, toggleFeature, getEngineState } from './engine'
import { getSystemMouseSpeed } from './systemSettings'
import { saveConfig, loadConfig } from './store'

// Global Config State
let appConfig = {
    active: true,
    features: getEngineState().features,
    overlay: { enabled: false, position: 'top-left', opacity: 0.8 }
}

// Helper to register shortcuts dynamically
function registerShortcuts() {
  globalShortcut.unregisterAll()
  
  const state = getEngineState()
  
  // Double Click (Burst)
  if (state.features.double.hotkey) {
    try {
      globalShortcut.register(state.features.double.hotkey, () => {
        toggleFeature('double')
        BrowserWindow.getAllWindows().forEach((win) => {
          win.webContents.send('state-update', getEngineState())
        })
      })
    } catch (e) { console.error('Failed to register shortcut for double', e) }
  }

  // Scroll (Auto Ping)
  if (state.features.scroll.hotkey) {
    try {
      globalShortcut.register(state.features.scroll.hotkey, () => {
        toggleFeature('scroll')
        BrowserWindow.getAllWindows().forEach((win) => {
          win.webContents.send('state-update', getEngineState())
        })
      })
    } catch (e) { console.error('Failed to register shortcut for scroll', e) }
  }

  // Rapid Fire
  if (state.features.rapidfire.hotkey) {
    try {
      globalShortcut.register(state.features.rapidfire.hotkey, () => {
        toggleFeature('rapidfire')
        BrowserWindow.getAllWindows().forEach((win) => {
          win.webContents.send('state-update', getEngineState())
        })
      })
    } catch (e) { console.error('Failed to register shortcut for rapidfire', e) }
  }

  // Right Shooter
  if (state.features.rightshooter.hotkey) {
    try {
      globalShortcut.register(state.features.rightshooter.hotkey, () => {
        toggleFeature('rightshooter')
        BrowserWindow.getAllWindows().forEach((win) => {
          win.webContents.send('state-update', getEngineState())
        })
      })
    } catch (e) { console.error('Failed to register shortcut for rightshooter', e) }
  }
}

let tray: Tray | null = null
let mainWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null

function createOverlayWindow(): void {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width, height } = primaryDisplay.workAreaSize

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    show: false, // Show only when ready
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false, // Click-through mostly
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  overlayWindow.setIgnoreMouseEvents(true, { forward: true })
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  overlayWindow.setAlwaysOnTop(true, 'screen-saver')

  // Keep window on top
  setInterval(() => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.moveTop()
        overlayWindow.setAlwaysOnTop(true, 'screen-saver')
    }
  }, 2000)

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    overlayWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#overlay`)
  } else {
    overlayWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'overlay' })
  }

  overlayWindow.on('ready-to-show', () => {
    // Only show if enabled in config
    if (appConfig.overlay.enabled) {
        overlayWindow?.showInactive()
    }
  })
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    icon: join(__dirname, '../../resources/icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // Minimizar para a bandeja (Tray) ao invés de fechar
  mainWindow.on('close', (event) => {
    // @ts-ignore
    if (!app.isQuitting) {
       event.preventDefault()
       mainWindow?.hide()
    }
    return false
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    // Someone tried to run a second instance, we should focus our window.
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  // This method will be called when Electron has finished
  // initialization and is ready to create browser windows.
  // Some APIs can only be used after this event occurs.
  app.whenReady().then(async () => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.nuvuria.el2111')

  // Load Config
  const saved = await loadConfig()
  if (saved) {
      // @ts-ignore
      appConfig = saved
      updateEngineConfig({ active: saved.active, features: saved.features, macros: saved.macros || [] })
  }

  // Setup Tray
  const trayIcon = nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
  tray = new Tray(trayIcon)
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Abrir Nuvuria EL-2111', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Sair', click: () => {
        // @ts-ignore
        app.isQuitting = true
        app.quit()
      } 
    }
  ])
  
  tray.setToolTip('Nuvuria EL-2111 Software')
  tray.setContextMenu(contextMenu)
  
  tray.on('double-click', () => {
      mainWindow?.show()
  })

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // Overlay Config Logic
  ipcMain.on('set-overlay-config', (_, config) => {
    // @ts-ignore
    appConfig.overlay = { ...appConfig.overlay, ...config }
    saveConfig(appConfig)
    
    // Update window size/position if needed, but for now we handle positioning in CSS via React
    // Just forward to overlay window
    if (overlayWindow) {
        // @ts-ignore
        if (!appConfig.overlay.enabled) {
            overlayWindow.hide()
        } else {
            overlayWindow.showInactive()
            // Reset click-through just in case
            overlayWindow.setIgnoreMouseEvents(true, { forward: true })
        }
        // @ts-ignore
        overlayWindow.webContents.send('overlay-update', { config: appConfig.overlay })
    }
  })

  ipcMain.on('request-overlay-state', (event) => {
      // Send current config and features
      const state = getEngineState()
      event.reply('overlay-update', { 
          // @ts-ignore
          config: appConfig.overlay,
          features: {
              double: state.features.double.enabled,
              rapidfire: state.features.rapidfire.enabled,
              rightshooter: state.features.rightshooter.enabled,
              scroll: state.features.scroll.enabled
          },
          macros: state.macros?.filter(m => m.showInOverlay !== false) || []
      })
  })

  // Engine Config
  ipcMain.on('update-config', (_, config) => {
    updateEngineConfig(config)
    
    // Save to store
    if (appConfig) {
        appConfig.features = config.features
        appConfig.active = config.active
        // @ts-ignore
        appConfig.macros = config.macros || []
        saveConfig(appConfig)
    }

    // Re-register shortcuts when config changes
    registerShortcuts()
    
    // Notify overlay of feature changes
    if (overlayWindow) {
         overlayWindow.webContents.send('overlay-update', {
             features: {
                double: { enabled: config.features.double.enabled, showInOverlay: config.features.double.showInOverlay },
                rapidfire: { enabled: config.features.rapidfire.enabled, showInOverlay: config.features.rapidfire.showInOverlay },
                rightshooter: { enabled: config.features.rightshooter.enabled, showInOverlay: config.features.rightshooter.showInOverlay },
                scroll: { enabled: config.features.scroll.enabled, showInOverlay: config.features.scroll.showInOverlay }
             },
             // @ts-ignore
             macros: config.macros?.filter(m => m.showInOverlay !== false) || []
         })
    }
  })

  // Device Discovery
  ipcMain.handle('list-devices', () => {
    return listHidDevices()
  })

  ipcMain.on('set-target-device', (_, { vid, pid }) => {
    setTargetDevice(vid, pid)
  })

  ipcMain.on('reconnect-device', () => {
    setTargetDevice(0x10c4, 0x0005) 
  })

  // System Settings
  ipcMain.handle('get-mouse-speed', async () => {
    return await getSystemMouseSpeed()
  })
  
  ipcMain.on('open-cursor-settings', () => {
    shell.openExternal('ms-settings:easeofaccess-mousepointer')
  })

  ipcMain.on('open-mouse-settings', () => {
    shell.openExternal('ms-settings:mousetouchpad')
  })

  // Mock de licença para compatibilidade (Sempre true)
  ipcMain.handle('verify-local-license', async () => {
      return true
  })

  ipcMain.handle('activate-license', async () => {
      return { success: true }
  })

  ipcMain.handle('get-initial-state', async () => {
      return appConfig
  })

  // Start the HID Engine
  initEngine((status) => {
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send('device-status', status)
    })
  })

  // Register Shortcuts
  registerShortcuts()

  createWindow()
  createOverlayWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
