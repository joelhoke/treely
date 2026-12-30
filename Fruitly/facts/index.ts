import type {FunFact} from '../../src/engine/catalog.js'
import type {Variety} from '../../src/engine/fruitly/index.js'
import {originalFacts} from './original.js'
import {orchardFacts} from './orchard.js'
import {forestFacts} from './forest.js'
import {cultivarFacts} from './cultivars.js'

// A plain entry uses the fruit study's own reference. A pair supplies a
// different source for that fact. Cultivars have their own study keys.
type Entry=string|readonly [string,string]
export const fruitFacts:Readonly<Record<string,Entry>>={
  ...originalFacts,...orchardFacts,...forestFacts,...cultivarFacts
}

export function fruitFact(v:Variety):FunFact{
  const entry=fruitFacts[v.key]
  const [text,sourceUrl]=typeof entry==='string'?[entry,v.source]:entry
  return {text,sourceUrl,sourceTitle:v.name+' · '+new URL(sourceUrl).hostname.replace(/^www\./,'')}
}
