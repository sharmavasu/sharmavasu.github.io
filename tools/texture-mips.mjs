// Build the first level of detail for the forest materials with libwebp.
// Run from the project root with node tools/texture-mips.mjs.
import {readFileSync, mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

mkdirSync('forest/mips',{recursive:true})
function mip(name,bytes,size){
 execFileSync('cwebp',['-quiet','-q','83','-resize',String(size),'0','-o',
   'forest/mips/'+name.split('.')[0]+'.webp','--','-'],{input:bytes})
}
const files=[
 'dark_rock_diff.jpg','forest_ground_04_2k.jpg','leafy_grass.jpg',
 'lichen_rock.jpg','knotted_pine_bark.jpg','rough_wood_2k.jpg','branch.webp',
 'lichen_rock_nor_gl.jpg','forest_ground_04_nor_gl.jpg','dark_rock_nor_gl.jpg',
 'knotted_pine_bark_nor_gl.jpg','rough_wood_nor_gl.jpg','leaves_forest_ground_2k.jpg',
 'leaves_forest_ground_nor_gl.jpg','leafy_grass_nor_gl.jpg','ganges_river_pebbles_2k.jpg','study.png'
]
for(const name of files)mip(name,readFileSync('forest/'+name),name==='study.png'?1024:512)
const fir=readFileSync('forest/fir_tree_01.glb')
const end=20+fir.readUInt32LE(12)
const {images,bufferViews}=JSON.parse(fir.subarray(20,end))
const image=images.find(i=>i.name.startsWith('fir_tree_01_twig_diff'))
const {byteOffset,byteLength}=bufferViews[image.bufferView]
const start=end+8+byteOffset
mip('fir',fir.subarray(start,start+byteLength),1024)

// Preserve the entire field of view and height scale in the first terrain LOD.
import {writeFileSync} from 'node:fs'
function terrain(name,cols,rows,w,h,stride){
 const input=readFileSync('forest/'+name)
 const output=Buffer.alloc(2*((cols-1)/stride+1)*((rows-1)/stride+1)+4*((w-1)/stride+1)*((h-1)/stride+1))
 let cursor=0
 function sample(width,height,offset,bytes){
  for(let y=0;y<height;y+=stride)for(let x=0;x<width;x+=stride){
   const at=offset+(y*width+x)*bytes
   input.copy(output,cursor,at,at+bytes)
   cursor+=bytes
  }
 }
 sample(cols,rows,0,2)
 sample(w,h,2*cols*rows,4)
 writeFileSync('forest/mips/'+name,output)
}
terrain('manali.relief',511,511,1531,1531,6)
terrain('trisul.bin',2561,769,2561,1537,8)
