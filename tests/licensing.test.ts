import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {generateTree,toJSON} from '../src/engine/index.js'

test('specimen credits distinguish export permissions from Tallo data and describe the fit used',()=>{
  for(const species of ['pinus-pinea','ginkgo-biloba']){
    const tree=generateTree({species,seed:42})
    const {attribution:{treely,tallo}}=JSON.parse(toJSON(tree.sample({maturity:.25})))
    assert.match(treely.licenseUrl,/\/EXPORT_LICENSE\.md$/)
    assert.equal(tallo.title,'Tallo v1.0.0')
    assert.match(tallo.creators,/Jucker/)
    assert.equal(tallo.sourceUrl,'https://doi.org/10.5281/zenodo.6637599')
    assert.equal(tallo.paperUrl,'https://doi.org/10.1111/gcb.16302')
    assert.equal(tallo.licenseUrl,'https://creativecommons.org/licenses/by/4.0/')
    assert.match(tallo.changes,species==='pinus-pinea'?/30% log-linear fit/:/No fit was used/)
  }
})

test('bundled software and font notices match the installed dependencies',()=>{
  const read=(file:string)=>readFileSync(file,'utf8').replaceAll('\r\n','\n')
  for(const [name,pkg] of Object.entries({
    'Three':'three',
    'DM-Sans':'@fontsource-variable/dm-sans',
    'IBM-Plex-Mono':'@fontsource/ibm-plex-mono',
    'Instrument-Serif':'@fontsource/instrument-serif'
  })){
    assert.equal(read('public/licenses/'+name+'.txt'),read('node_modules/'+pkg+'/LICENSE'),name)
  }
  const vite=read('public/licenses/Vite.txt')
  assert.ok(vite.startsWith('MIT License')&&read('node_modules/vite/LICENSE.md').includes(vite))
})
