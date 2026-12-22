import {defineConfig} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
export default defineConfig({
  root,base:'./',publicDir:false,
  plugins:[{
    name:'fruitly-notices',
    generateBundle(){
      const parent=new URL('../',import.meta.url),licenses=new URL('public/licenses/',parent)
      for(const fileName of ['LICENSE','EXPORT_LICENSE.md','THIRD_PARTY_NOTICES.md']){
        this.emitFile({type:'asset',fileName,source:readFileSync(new URL(fileName,parent))})
      }
      for(const file of readdirSync(licenses)){
        this.emitFile({type:'asset',fileName:'licenses/'+file,source:readFileSync(new URL(file,licenses))})
      }
    }
  }],
  server:{host:'127.0.0.1',fs:{allow:[fileURLToPath(new URL('..',import.meta.url))]}},
  build:{
    outDir:'dist',
    rollupOptions:{output:{
      // Use the same cache boundaries as Treely. Shader and UI edits
      // leave the station archive, species data and renderer cacheable.
      manualChunks(id){
        if(/\/src\/engine\/(additions|allometry|facts|places|registry|traits)\.ts$/.test(id))return 'species'
        if(id.endsWith('/src/engine/fruitly/records.ts'))return 'fruitly-stations'
        if(id.endsWith('/three/build/three.core.js'))return 'three-core'
        if(id.endsWith('/three/build/three.module.js'))return 'three-webgl'
      }
    }}
  }
})
