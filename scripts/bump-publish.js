#!/usr/bin/env node
/*
 * Sube la versión de la raíz y de los 3 paquetes y actualiza las referencias
 * cruzadas entre ellos (dependencies, devDependencies y peerDependencies).
 * Por defecto solo hace bump. Con --publish también compila y publica en npm.
 *
 * Uso:
 *   node scripts/bump-publish.js               # solo bump (patch, por defecto)
 *   node scripts/bump-publish.js minor         # bump minor | major | patch
 *   node scripts/bump-publish.js --publish     # bump + login npm + build + publish
 *   node scripts/bump-publish.js --skip-build  # con --publish, no compila
 *   node scripts/bump-publish.js --git         # además hace commit, tag y push (por defecto no toca git)
 *   node scripts/bump-publish.js --dry-run     # npm publish --dry-run y sin git
 */
const fs = require('fs')
const path = require('path')
const {execSync, spawnSync} = require('child_process')

const ROOT = path.resolve(__dirname, '..')
// Orden de publicación: mandarina primero, porque los otros dos dependen de él.
const PACKAGES = ['mandarina', 'mandarina-antd', 'mandarina-server']
const DEP_KEYS = ['dependencies', 'devDependencies', 'peerDependencies']

const args = process.argv.slice(2)
const level = args.find(a => ['patch', 'minor', 'major'].includes(a)) || 'patch'
const dryRun = args.includes('--dry-run')
const skipBuild = args.includes('--skip-build')
const bumpOnly = !args.includes('--publish') && !dryRun
const noGit = dryRun || bumpOnly || !args.includes('--git')

const run = (cmd, cwd = ROOT) => {
    console.log(`\n$ ${cmd}${cwd !== ROOT ? `   (${path.relative(ROOT, cwd)})` : ''}`)
    execSync(cmd, {cwd, stdio: 'inherit'})
}
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n')

const bump = (version, level) => {
    const [major, minor, patch] = version.split('-')[0].split('.').map(Number)
    if (level === 'major') return `${major + 1}.0.0`
    if (level === 'minor') return `${major}.${minor + 1}.0`
    return `${major}.${minor}.${patch + 1}`
}

// 1. Sesión npm: si el token no vale, login por navegador.
if (!bumpOnly) {
    const whoami = spawnSync('npm', ['whoami'], {cwd: ROOT, encoding: 'utf8'})
    if (whoami.status !== 0) {
        console.log('No hay sesión válida en npm; abriendo login en el navegador…')
        run('npm login --auth-type=web')
    } else {
        console.log(`npm: sesión iniciada como ${whoami.stdout.trim()}`)
    }
}

// 2. Calcular versión nueva a partir de la raíz.
const rootPkgFile = path.join(ROOT, 'package.json')
const rootPkg = readJson(rootPkgFile)
const newVersion = bump(rootPkg.version, level)
console.log(`\nVersión: ${rootPkg.version} → ${newVersion}`)

// 3. Escribir versión en raíz + paquetes y actualizar referencias cruzadas.
rootPkg.version = newVersion
writeJson(rootPkgFile, rootPkg)
for (const name of PACKAGES) {
    const file = path.join(ROOT, 'packages', name, 'package.json')
    const pkg = readJson(file)
    pkg.version = newVersion
    for (const key of DEP_KEYS) {
        for (const dep of PACKAGES) {
            // Las devDependencies "file:../mandarina" son enlaces locales (npm las instala
            // como symlink) y no llevan versión: se dejan tal cual.
            if (pkg[key] && pkg[key][dep] && !pkg[key][dep].startsWith("file:")) {
                // Conserva el prefijo de rango (^, ~) si lo hubiera.
                const prefix = (pkg[key][dep].match(/^[\^~]/) || [''])[0]
                pkg[key][dep] = prefix + newVersion
                console.log(`  ${name} ${key}.${dep} = ${pkg[key][dep]}`)
            }
        }
    }
    writeJson(file, pkg)
}

// 4. Compilar (build/ está versionado y es lo que se publica).
// Equivale a `npm run tsc`, pero con el tsc local para no depender del PATH.
if (!bumpOnly && !skipBuild) {
    const tsc = path.join(ROOT, 'node_modules', '.bin', 'tsc')
    for (const project of [
        'packages/mandarina',
        'packages/mandarina-server',
        'packages/mandarina-antd/tsconfig.ts.json',
        'packages/mandarina-antd/tsconfig.js.json',
    ]) run(`"${tsc}" -p ${project}`)
}

// 5. Commit + tags.
if (!noGit) {
    run(`git add package.json ${PACKAGES.map(p => `packages/${p}/package.json packages/${p}/build`).join(' ')}`)
    run(`git commit -m "v${newVersion}"`)
    run(`git tag v${newVersion}`)
    run(`git tag ${newVersion}`)
}

// 6. Publicar. Con --auth-type=web npm abre el navegador para el 2FA; si marcas
//    "no pedir de nuevo durante 5 minutos", los siguientes paquetes no lo piden.
if (!bumpOnly) {
    for (const name of PACKAGES) {
        run(`npm publish --auth-type=web${dryRun ? ' --dry-run' : ''}`, path.join(ROOT, 'packages', name))
    }
}

// 7. Push.
if (!noGit) {
    run('git push')
    run('git push --tags')
}

console.log(bumpOnly
    ? `\n✔ Bump ${PACKAGES.join(', ')} @ ${newVersion}`
    : `\n✔ Publicado ${PACKAGES.join(', ')} @ ${newVersion}`)
