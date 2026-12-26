const { app, screen, BrowserWindow, Menu, ipcMain, shell, dialog } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { serve } = require('./host.cjs')
const base = path.dirname(process.execPath)
const profile = process.env.NT_TEST_PROFILE || path.join(base, '玩家数据')
fs.mkdirSync(profile, { recursive: true })
app.setName('智潮纪元')
app.setPath('userData', profile)
app.setAppUserModelId('studio.neuraltide.game')
let win, server, opening
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  })
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    const site = path.join(__dirname, 'site')
    ipcMain.handle('host', async () => {
      if (server) return server.url
      if (!opening) {
        const options = { root: site, data: path.join(profile, '联机存档'), lan: true }
        opening = serve(options).catch((err) => {
          if (err.code === 'EADDRINUSE') return serve({ ...options, port: 0 })
          throw err
        })
      }
      try {
        server = await opening
        return server.url
      } finally {
        opening = null
      }
    })
    ipcMain.on('fullscreen', () => win.setFullScreen(!win.isFullScreen()))
    ipcMain.on('quit', () => app.quit())
    const area = screen.getPrimaryDisplay().workAreaSize
    const compact = area.width < 1550 || area.height < 950
    win = new BrowserWindow({
      title: '智潮纪元  ·  NEURAL TIDE',
      width: Math.min(1540, area.width),
      height: Math.min(930, area.height),
      minWidth: Math.min(960, area.width),
      minHeight: Math.min(640, area.height),
      backgroundColor: '#07171f',
      show: false,
      autoHideMenuBar: true,
      icon: path.join(site, 'icon.ico'),
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, 'preload.cjs'),
        spellcheck: false,
        backgroundThrottling: !(process.env.NT_TEST_PROFILE && process.env.NT_QUIET_TEST === '1'),
      },
    })
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//.test(url)) void shell.openExternal(url)
      return { action: 'deny' }
    })
    win.webContents.on('will-navigate', (ev) => ev.preventDefault())
    win.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && input.key === 'F11') {
        win.setFullScreen(!win.isFullScreen())
        event.preventDefault()
      }
    })
    win.once('ready-to-show', () => {
      if (process.env.NT_TEST_PROFILE && process.env.NT_QUIET_TEST === '1') return
      if (compact) win.maximize()
      win.show()
    })
    win.loadFile(path.join(site, 'index.html')).catch((err) => dialog.showErrorBox('启动失败', err.message))
  })
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', () => {
    if (server) void server.close()
  })
}
