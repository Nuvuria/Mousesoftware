import { promises as fs } from 'fs'
import { join } from 'path'
import { app } from 'electron'

const CONFIG_FILE = join(app.getPath('userData'), 'config.json')

export const saveConfig = async (config: any) => {
    try {
        await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2))
    } catch (e) {
        console.error('Failed to save config:', e)
    }
}

export const loadConfig = async () => {
    try {
        const content = await fs.readFile(CONFIG_FILE, 'utf-8')
        return JSON.parse(content)
    } catch (e) {
        return null
    }
}
