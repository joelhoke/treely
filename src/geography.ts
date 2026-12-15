import type {Species} from './engine/index.js'

export const normalize=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/['‘’ʻʼ.]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export function searchText(p:Species){
  return normalize([p.name,p.scientific,p.region,p.family,p.description,p.location.label,
    p.location.status,p.origin.habitat,p.origin.description,p.origin.deposited??'',
    p.rootOrigin?'root sucker suckering clonal root lifecycle seed lifecycle':'',
    p.origin.route==='sucker'?'root sucker suckering clonal seedless':'seed germination '+p.origin.kind,
    p.origin.deposited==='cache'?'bird cache cached nutcracker':p.origin.deposited==='fork'?'host fork aerial root epiphyte':
    p.origin.kind==='float'?'tidal floating fruit':p.origin.kind==='twin'?'two long wings rotating fruit':'',...p.aliases,...p.islands].join(' '))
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
// Group only on the visible hemisphere, in screen pixels. Keep a real
// location as the centre so a tight cluster never drifts into the sea.
export function clusters(pins:Pin[],spacing:number){
  const groups:(Pin & {members:number[]})[]=[]
  for(const pin of pins){
    const hit=groups.find(g=>(g.x-pin.x)**2+(g.y-pin.y)**2<spacing**2)
    if(hit)hit.members.push(pin.index)
    else groups.push({...pin,members:[pin.index]})
  }
  return groups
}
