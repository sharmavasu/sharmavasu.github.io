import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {restoreHeights} from '../valley.js'
import {unpack} from '../forest-assets.js'

const asset=path=>readFile(new URL('../forest/'+path,import.meta.url))
for(const [name,file,cols,rows,stride] of [
 ['trisul','trisul.bin',2561,385,1],
 ['manali','manali.relief',256,256,2]
]){
 test(name+' optimized heights exactly match retained source vertices',async()=>{
  const [source,packed]=await Promise.all([asset(file),asset('optimized/'+name+'.heights.gz')])
  const heights=restoreHeights(new Uint8Array(await unpack(new Response(packed))),cols)
  assert.equal(heights.length,rows*cols)
  const sourceCols=(cols-1)*stride+1
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const stored=source.readInt16LE(2*(2*y*sourceCols+x*stride))
   if(heights[y*cols+x]!==stored)assert.fail('Height mismatch at '+x+','+y)
  }
 })
}
