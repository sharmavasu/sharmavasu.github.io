import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from '../dyno.js'

test('the stock tune fails and a balanced setup meets all three goals',()=>{
 assert.equal(simulate(-4,0,380).meets,false)
 const result=simulate(3,4,300)
 assert.equal(result.meets,true)
 assert.equal(result.at(result.peak),result.power)
 assert.ok(result.at(4000)<result.power&&result.at(12000)<result.power)
 assert.equal(simulate(0,4,300).meets,false,'hot even with enough power')
 assert.equal(simulate(3,4,240).meets,false,'peak too late')
})

test('every available tune can be brought into range by following the feedback',()=>{
 let passes=0
 for(let fuel=-6;fuel<=10;fuel++)for(let timing=-4;timing<=10;timing++)for(let intake=240;intake<=400;intake+=10){
  const setup=[fuel,timing,intake]
  let result=simulate(...setup)
  if(result.meets)passes++
  for(let n=0;n<60&&!result.meets;n++){
   const {tip}=result
   if(tip.startsWith('Lengthen'))setup[2]+=10
   else if(tip.startsWith('Shorten'))setup[2]-=10
   else if(/Add fuel|Increase fuel/.test(tip))setup[0]++
   else if(tip.includes('Reduce fuel'))setup[0]--
   else if(tip.startsWith('Advance'))setup[1]++
   else setup[1]--
   result=simulate(...setup)
  }
  assert.ok(result.meets, [fuel,timing,intake].join(','))
 }
 assert.ok(passes>10)
})
