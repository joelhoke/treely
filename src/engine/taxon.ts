import type {Display,Origin} from './traits.js'
import type {Place} from './places.js'
import type {Values} from './registry.js'

type Ref=[string,string]
export interface Addition {
  scientific:string
  name:string
  form:string
  family:string
  region:string
  place:Place
  leaf:string
  young:string
  description:string
  values:Values
  colors:[string,string,string]
  bark:[string,number,number]
  origin:Origin
  display:Display
  refs:[Ref,...Ref[]]
  fact:{text:string,sourceTitle:string,sourceUrl:string}
}
export function taxon<F extends string>(form:F,scientific:string,name:string,family:string,region:string,place:Place,
  leaf:string,young:string,description:string,values:Values,colors:Addition['colors'],bark:Addition['bark'],
  origin:Origin,display:Display,text:string,...refs:Addition['refs']):Addition & {form:F}{
  // A distribution record can be the second citation. Cite the descriptive
  // account for morphology, and keep the range evidence on the pin.
  const [sourceTitle,sourceUrl]=refs.findLast(([,url])=>!url.includes('powo.science.kew.org'))??refs[0]
  return {form,scientific,name,family,region,place,leaf,young,description,values,colors,bark,origin,display,
    refs,fact:{text,sourceTitle,sourceUrl}}
}
