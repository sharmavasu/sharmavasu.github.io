import {loadAsset} from './assets.js'

// One immutable quality choice per visit. Never change geometry or
// collisions after the loading screen has handed control to the player.
export function chooseQuality(search,device,coarse){
 const value=new URLSearchParams(search).get('quality')
 if(['compact','balanced','full'].includes(value))return value
 const slow=['slow-2g','2g','3g'].includes(device.connection?.effectiveType)
 return device.connection?.saveData||slow||device.deviceMemory<=4||coarse?'compact':'balanced'
}
export const trees=['fir_tree_01','fir_sapling_medium','tree_small_02','pine_sapling_small']
export const grove=['fern_02','shrub_03','nettle_plant','rock_moss_set_01','pine_roots','dead_tree_trunk']
export const textures=[
 'dark_rock_diff.jpg','forest_ground_04_2k.jpg','leafy_grass.jpg',
 'lichen_rock.jpg','rough_wood_2k.jpg','knotted_pine_bark.jpg','branch.webp',
 'lichen_rock_nor_gl.jpg','forest_ground_04_nor_gl.jpg','dark_rock_nor_gl.jpg',
 'knotted_pine_bark_nor_gl.jpg','rough_wood_nor_gl.jpg','leaves_forest_ground_2k.jpg',
 'leaves_forest_ground_nor_gl.jpg','leafy_grass_nor_gl.jpg','ganges_river_pebbles_2k.jpg'
]
export function materialPath(file,quality){
 if(quality==='full')return 'forest/'+file
 const dir=quality==='compact'?'mips':'optimized'
 return 'forest/'+dir+'/'+file.replace(/\.\w+$/,'.webp')
}
export function maskPath(name,quality){
 return quality==='full'?'forest/'+name+'-alpha.jpg':'forest/optimized/'+name+'-alpha.webp'
}
export function modelPath(name,quality){
 return quality==='full'?'forest/'+name+'.glb':'forest/optimized/'+name+'.glb.gz'
}

export function loadPlant(loader,name,quality){
 const full=modelPath(name,'full')
 return quality==='full'?loadAsset(loader,full):loadPacked(loader,name,full)
}

export async function unpack(response){
 if(!response.ok)throw Error('Could not download '+response.url)
 const blob=await response.blob()
 const header=new Uint8Array(await blob.slice(0,2).arrayBuffer())
 // Some static hosts send Content-Encoding: gzip and inflate it for us.
 if(header[0]!==31||header[1]!==139)return blob.arrayBuffer()
 return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export async function loadPacked(loader,name,fallback){
 if(typeof DecompressionStream!=='undefined'){
  try{
   const data=await unpack(await fetch(modelPath(name,'balanced')))
   return await loader.parseAsync(data,'')
  }catch(error){console.warn('Using original model for '+name,error)}
 }
 return loadAsset(loader,fallback)
}

// Bagh needs real cover even on a slow connection.
export const groundCover=quality=>quality==='compact'?grove.slice(0,2):grove

// Share the browser's preload list with the per-quality download budget.
export function startupFiles(quality){
 const files=new Set(['forest/rise.webp','forest/mips/fir.webp',
  'forest/roar.wav',maskPath('fir_tree_01',quality),
  modelPath('welcome','balanced'),modelPath('bengal','balanced')])
 for(const name of textures)files.add(materialPath(name,quality))
 for(const name of [...(quality==='compact'?[]:trees),...groundCover(quality)]){
  files.add(modelPath(name,quality))
  if(!grove.includes(name)||grove.indexOf(name)<3)files.add(maskPath(name,quality))
 }
 if(quality==='balanced'){
  for(const name of ['manali','trisul']){
   files.add('forest/optimized/'+name+'.webp')
   files.add('forest/optimized/'+name+'.heights.gz')
  }
 }else{
  const dir=quality==='compact'?'forest/mips/':'forest/'
  files.add(dir+'manali.relief')
  files.add(dir+'trisul.bin?v=2')
 }
 return [...files]
}

// A visitor may still choose any of the three modes. Fetch only URLs
// shared by all three, so choosing Compact never downloads full textures.
export const modes=['compact','balanced','full']
export function sharedFiles(){
 const [first,...others]=modes.map(mode=>new Set(startupFiles(mode)))
 return [...first].filter(url=>others.every(files=>files.has(url)))
}
