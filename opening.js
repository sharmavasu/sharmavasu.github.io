// Each pack has a length-prefixed JSON index followed by the individual
// byte strings. Blobs share the unpacked buffer until the first frame.
export function readPack(buffer){
 const length=new DataView(buffer).getUint32(0,true)
 let offset=4+length
 const entries=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,length)))
 const data=new Blob([buffer]),files=new Map()
 for(const [name,size] of entries){
  if(!Number.isSafeInteger(size)||size<1||files.has(name))throw Error('Invalid opening asset')
  files.set(name,data.slice(offset,offset+size,name.endsWith('.webp')?'image/webp':'application/octet-stream'))
  offset+=size
 }
 if(offset!==data.size)throw Error('Incomplete opening pack')
 return files
}
export async function fetchPack(name,retry=true){
 if(typeof DecompressionStream==='undefined')return new Map()
 try{
  const response=await fetch('forest/optimized/'+name+'.pack.gz',retry?{}:{cache:'reload'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const blob=await response.blob()
  const header=new Uint8Array(await blob.slice(0,2).arrayBuffer())
  const data=header[0]===31&&header[1]===139
   ?await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   :await blob.arrayBuffer()
  return readPack(data)
 }catch(error){
  if(retry){
   await new Promise(resolve=>setTimeout(resolve,300))
   return fetchPack(name,false)
  }
  console.warn('Falling back to individual files for '+name,error)
  return new Map()
 }
}
