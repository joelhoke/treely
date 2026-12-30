import {icon} from './icons.js'
import type {Species} from './engine/catalog.js'

export function factCallout({text,sourceTitle,sourceUrl}:Species['funFact'],full=false){
  const link=`<a href="${sourceUrl}" target="_blank" rel="noopener noreferrer" title="${sourceTitle}" aria-label="${sourceTitle}">${full?sourceTitle:'Source'} ${icon('external',14)}</a>`
  return `<section class="fact"><div><h3>${icon('leaf',17)}Did you know?</h3>${full?'':link}</div><p>${text}</p>${full?link:''}</section>`
}
