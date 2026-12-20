// Run node tools/build-site.mjs after changing game scripts. GitHub Pages
// serves the checked-in bundle. Local previews use source modules by default.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const manifest='tools/game-inputs.json'
const check=process.argv.includes('--check')
const read=path=>readFileSync(path)
if(!check){
 execFileSync('npm',['exec','--yes','--package=esbuild@0.28.1','--',
  'esbuild','journey.js','--bundle','--minify','--format=esm',
  '--outfile=game.bundle.js','--metafile='+manifest],{stdio:'inherit'})
 const files=Object.keys(JSON.parse(read(manifest)).inputs).map(path=>path.split('?')[0])
 writeFileSync(manifest,JSON.stringify([...new Set(files)].sort(),null,2)+'\n')
}
const hash=createHash('sha256')
for(const file of [...JSON.parse(read(manifest)),'game.bundle.js']){
 if(!existsSync(file))throw Error('Missing '+file+'. Run node tools/build-site.mjs')
 hash.update(file).update(read(file))
}
const version=hash.digest('hex').slice(0,12)
const html=read('index.html').toString()
const updated=html.replace(/(game\.bundle\.js|forest-assets\.js)\?v=\w+/g,'$1?v='+version)
if(check&&html!==updated)throw Error('Stale production bundle. Run node tools/build-site.mjs')
if(!check)writeFileSync('index.html',updated)
