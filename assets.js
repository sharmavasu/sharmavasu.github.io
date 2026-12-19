// Local dev servers can reject bursts of parallel requests. Retry transient
// failures, and keep a missing optional plant from blocking the whole walk.
export async function loadAsset(loader,url){
 for(let attempt=0;attempt<3;attempt++){
  try{return await loader.loadAsync(url)}
  catch(error){
   if(attempt===2)throw error
   await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)))
  }
 }
}
