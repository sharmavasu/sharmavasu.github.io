// Fictional game model. The intake shifts the power band, fuel changes
// charge cooling, and timing trades power against heat. Values are for play.
export function simulate(fuel,timing,intake){
 const peak=9600-20*(intake-300)
 const heat=Math.round(97+1.35*(timing-3)-1.3*(fuel-3))
 const power=Math.round(10*Math.max(29,63-.19*(fuel-2)**2-.28*(timing-4)**2))/10
 const meets=power>=60&&heat<=98&&peak>=9000&&peak<=10000
 let tip=''
 if(peak>10000)tip='Lengthen the intake to bring peak power down the rev range.'
 else if(peak<9000)tip='Shorten the intake to move peak power to higher revs.'
 else if(heat>98)tip=fuel<4?'Running hot. Add fuel to cool it down.':'Running hot. Back off the ignition timing.'
 else if(power<60){
  if(Math.abs(timing-4)>Math.abs(fuel-2))tip=timing<4?'Advance the ignition for more power.':'Reduce the ignition advance for more power.'
  else tip=fuel>2?'Too rich. Reduce fuel trim to gain power.':'Too lean. Increase fuel trim to gain power.'
 }
 return {peak,heat,power,meets,tip,at:rpm=>power*Math.exp(-(((rpm-peak)/(rpm<peak?4820:2860))**2))}
}

export function dyno({el,rev,record,complete,reduced}){
 const fields=['fuel','timing','intake'].map(el)
 const status=el('dyno-tip'),run=el('run-dyno'),chart=el('trace')
 const readout=el('dyno-rpm'),marker=el('sweep'),power=el('kw'),peak=el('peak'),temp=el('heat')
 const duration=reduced?.45:3.6
 let tune,progress=0,running=false,passed=false,stop
 function finish(){
  stop?.()
  stop=null
  running=false
  run.disabled=false
  fields.forEach(field=>field.disabled=false)
 }
 function trace(map){
  return Array.from({length:81},(_,i)=>(i?'L':'M')+(i*6)+' '+(102-1.46*map.at(4000+i*100)).toFixed(2)).join(' ')
 }
 function meter(t){
  const rpm=4000+t*8000
  marker.setAttribute('x1',480*t)
  marker.setAttribute('x2',480*t)
  marker.style.display=running?'':'none'
  readout.textContent=running?Math.round(rpm/50)*50+' rpm':'Power · kW'
  power.textContent=(running?tune.at(rpm):tune.power).toFixed(1)+' kW'
  peak.textContent=tune.peak.toLocaleString('en-US')+' rpm'
  temp.textContent=tune.heat+' °C'
  power.classList.toggle('met',!running&&tune.power>=60)
  peak.classList.toggle('met',tune.peak>=9000&&tune.peak<=10000)
  temp.classList.toggle('met',tune.heat<=98)
 }
 function update(){
  const values=fields.map(field=>+field.value)
  tune=simulate(...values)
  fields.forEach(({id},i)=>{
   const value=values[i]
   el(id+'-out').textContent=(i<2&&value>0?'+':'')+value+['%','°',' mm'][i]
  })
  passed=false
  status.textContent=tune.meets?'All targets in range. Run the dyno to confirm.':'Adjust the engine map. Run the dyno for feedback.'
  chart.setAttribute('d',trace(tune))
  chart.style.strokeDasharray='none'
  run.textContent='Run dyno'
  meter(1)
 }
 function reset(){
  finish()
  fields.forEach(field=>field.value=field.defaultValue)
  update()
  el('baseline').setAttribute('d',trace(tune))
 }
 function start(){
  if(running)return
  if(passed)return complete()
  running=true
  progress=0
  fields.forEach(field=>field.disabled=true)
  run.disabled=true
  run.textContent='Testing…'
  status.textContent='Measuring output from 4,000 to 12,000 rpm…'
  stop=rev(duration)
 }
 function tick(dt,wheels){
  if(!running)return
  progress=Math.min(1,progress+dt/duration)
  if(!reduced)for(const wheel of wheels)wheel.rotation.z-=dt*(5+progress*24)
  meter(progress)
  chart.style.strokeDasharray=progress+' 1'
  if(progress===1){
   finish()
   passed=tune.meets
   if(passed)record()
   meter(1)
   chart.style.strokeDasharray='none'
   status.textContent=passed?'Tune confirmed. Return to the garage to find the portal.':tune.tip
   run.textContent=passed?'Return to garage':'Run again'
  }
 }
 fields.forEach(field=>field.oninput=update)
 el('dyno-reset').onclick=reset
 run.onclick=start
 return {tick,start,reset,finish}
}
