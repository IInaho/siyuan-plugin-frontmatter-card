import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import minimist from 'minimist'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const args = minimist(process.argv.slice(2))
const mode = args.mode || 'manual'

console.log(`Running release script in ${mode} mode...`)

try {
  // Read plugin.json to get version
  const pluginJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'plugin.json'), 'utf-8'))
  let currentVersion = pluginJson.version
  
  console.log(`Current version: ${currentVersion}`)
  
  // Calculate new version based on mode
  let newVersion = currentVersion
  const versionParts = currentVersion.split('.').map(Number)
  
  switch (mode) {
    case 'patch':
      versionParts[2] += 1
      break
    case 'minor':
      versionParts[1] += 1
      versionParts[2] = 0
      break
    case 'major':
      versionParts[0] += 1
      versionParts[1] = 0
      versionParts[2] = 0
      break
    case 'manual':
      // Keep current version
      break
    default:
      console.error(`Unknown mode: ${mode}`)
      process.exit(1)
  }
  
  newVersion = versionParts.join('.')
  
  if (mode !== 'manual') {
    console.log(`Updating version from ${currentVersion} to ${newVersion}`)
    
    // Update plugin.json
    pluginJson.version = newVersion
    fs.writeFileSync(path.join(__dirname, 'plugin.json'), JSON.stringify(pluginJson, null, 2) + '\n')
    
    // Update package.json
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf-8'))
    packageJson.version = newVersion
    fs.writeFileSync(path.join(__dirname, 'package.json'), JSON.stringify(packageJson, null, 2) + '\n')
  }
  
  // Build the plugin
  console.log('Building plugin...')
  execSync('npm run build', { stdio: 'inherit' })
  
  console.log(`Release completed successfully! Version: ${newVersion}`)
  
} catch (error) {
  console.error('Release failed:', error)
  process.exit(1)
}