// The title page starts the common pack before a mode is chosen.
// Individual URLs remain usable if a pack is missing or cannot decode.
export async function packedFile(url){
 const packs=globalThis.document?.getElementById?.('loading')?.packs
 if(!packs)return
 const name=url.replace(/^\.\//,'')
 for(const pack of packs){
  const file=(await pack).get(name)
  if(file)return file
 }
}

export async function loadAsset(loader,url){
 const file=await packedFile(url)
 if(file){
  const src=URL.createObjectURL(file)
  try{return await loader.loadAsync(src)}
  catch(error){console.warn('Retrying '+url,error)}
  finally{URL.revokeObjectURL(src)}
 }
 for(let attempt=0;attempt<3;attempt++){
  try{return await loader.loadAsync(url)}
  catch(error){
   if(attempt===2)throw error
   await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)))
  }
 }
}
