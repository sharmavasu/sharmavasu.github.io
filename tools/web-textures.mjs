// Generate the balanced forest material set with libwebp. The full source
// maps stay intact for ?quality=full. Run from the repository root.
import {mkdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

mkdirSync('forest/optimized',{recursive:true})
let bytes=0
function encode(name,size,quality){
 const output='forest/optimized/'+name.replace(/\.\w+$/,'.webp')
 execFileSync('cwebp',['-quiet','-mt','-m','5','-q',String(quality),'-resize',String(size),'0','forest/'+name,'-o',output])
 const n=statSync(output).size
 bytes+=n
 console.log(name,n)
}
for(const name of ['dark_rock_diff','forest_ground_04_2k','leafy_grass','lichen_rock','rough_wood_2k','knotted_pine_bark','leaves_forest_ground_2k','ganges_river_pebbles_2k']){
 encode(name+'.jpg',1024,79)
}
for(const name of ['lichen_rock','forest_ground_04','dark_rock','knotted_pine_bark','rough_wood','leaves_forest_ground','leafy_grass']){
 encode(name+'_nor_gl.jpg',768,76)
}
encode('branch.webp',1024,84)
encode('study.png',1280,84)
for(const name of ['fern_02','shrub_03','nettle_plant','fir_tree_01','fir_sapling_medium','tree_small_02','pine_sapling_small']){
 encode(name+'-alpha.jpg',1024,87)
}
console.log('WebP bytes',bytes)

// The sign and Bagh have custom node names and rig data. Store them
// losslessly and let the browser decompress before Three parses the GLB.
import {gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
for(const name of ['welcome','bengal']){
 writeFileSync('forest/optimized/'+name+'.glb.gz',gzipSync(readFileSync('forest/'+name+'.glb'),{level:9}))
}
