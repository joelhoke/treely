import {cultivarsFor,type Species} from './engine/index.js'

export const normalize=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/['‘’ʻʼ.]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

function speciesText(p:Species){
  return normalize([p.name,p.scientific,p.region,p.family,p.description,p.location.label,
    p.location.status,p.origin.habitat,p.origin.description,p.origin.deposited??'',
    p.rootOrigin?'root sucker suckering clonal root lifecycle seed lifecycle':'',
    p.origin.route==='sucker'?'root sucker suckering clonal seedless':'seed germination '+p.origin.kind,
    p.origin.deposited==='cache'?'bird cache cached nutcracker':p.origin.deposited==='fork'?'host fork aerial root epiphyte':
    p.origin.kind==='float'?'tidal floating fruit':p.origin.kind==='twin'?'two long wings rotating fruit':'',...p.aliases,...p.islands].join(' '))
}
export function searchText(p:Species){
  return [speciesText(p),...cultivarsFor(p.form).map(v=>normalize(v.name))].join(' ')
}

// Resolve a cultivar only when its own name explains the query. A search
// for “pear” must still open the default pear, even with named varieties.
export function atlasEntry(p:Species){
  const text=speciesText(p),names=[p.name,p.scientific,...p.aliases].map(normalize)
  const choices=cultivarsFor(p.form).map(v=>({...v,term:normalize(v.name)}))
  return (words:string[])=>{
    const query=words.join(' '),cultivar=choices.find(v=>v.term===query)
    if(cultivar)return {count:1,key:cultivar.key,name:cultivar.name,exact:true}
    const missing=words.filter(word=>!text.includes(word))
    if(!missing.length)return {count:choices.length,exact:names.includes(query)}
    const matches=choices.filter(v=>missing.every(word=>v.term.includes(word)))
    if(!matches.length)return
    const selected=matches.length===1?matches[0]:undefined
    return {count:matches.length,key:selected?.key,name:selected?.name,exact:false}
  }
}

export const statusLabel={
  native:'Native range',
  historical:'Historical range · extinct in the wild',
  uncertain:'Uncertain origin',
  domesticated:'Domestication region · wild origin uncertain'
}
export function coordinates(p:Species){
  const {latitude:y,longitude:x}=p.location
  return Math.abs(y).toFixed(2)+'° '+(y<0?'S':'N')+'  '+Math.abs(x).toFixed(2)+'° '+(x<0?'W':'E')
}

export type Pin={x:number,y:number,index:number}
export type Cluster=Pin & {members:number[]}

// Preserve actual geographic anchors. A member must travel farther to
// leave its previous group than two independent pins must to join.
export function clusters(pins:Pin[],spacing:number,previous:Cluster[]=[],priority=-1){
  const former=new Map<number,number>()
  for(const g of previous)for(const i of g.members)former.set(i,g.index)
  const representatives=new Set(previous.map(g=>g.index))
  const rank=(i:number)=>i===priority?0:representatives.has(i)?1:2
  const groups:Cluster[]=[]
  const merge=spacing*.94,split=spacing*1.14
  for(const pin of [...pins].sort((a,b)=>rank(a.index)-rank(b.index))){
    const prior=former.get(pin.index)
    let hit:Cluster|undefined,nearest=representatives.has(pin.index)?merge**2:spacing**2
    for(const g of groups){
      const distance=(g.x-pin.x)**2+(g.y-pin.y)**2
      if(g.index===prior&&distance<split**2){hit=g;break}
      if(distance<nearest){nearest=distance;hit=g}
    }
    if(hit)hit.members.push(pin.index)
    else groups.push({...pin,members:[pin.index]})
  }
  return groups
}
