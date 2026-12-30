import {defineConfig,loadEnv} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
export default defineConfig(({mode})=>{
  const bundled=!loadEnv(mode,root).VITE_TREELY_URL
  return {
    root,base:'./',publicDir:bundled?fileURLToPath(new URL('../public',import.meta.url)):false,
    plugins:[{
      name:'fruitly-notices',
      generateBundle(){
        const parent=new URL('../',import.meta.url),licenses=new URL('public/licenses/',parent)
        for(const fileName of ['LICENSE','EXPORT_LICENSE.md','THIRD_PARTY_NOTICES.md']){
          this.emitFile({type:'asset',fileName,source:readFileSync(new URL(fileName,parent))})
        }
        if(!bundled)for(const file of readdirSync(licenses)){
          this.emitFile({type:'asset',fileName:'licenses/'+file,source:readFileSync(new URL(file,licenses))})
        }
      }
    }],
    server:{host:'127.0.0.1',fs:{allow:[fileURLToPath(new URL('..',import.meta.url))]}},
    build:{
      // Habitat images load only when a tree enters that setting.
      assetsInlineLimit:file=>file.includes('/bakes/habitat/')?false:undefined,
      outDir:'dist',
      rollupOptions:{output:{
        // Use the same cache boundaries as Treely. Shader and UI edits
        // leave the station archive, species data and renderer cacheable.
        manualChunks(id){
          if(/\/src\/engine\/(additions|allometry|catalog|cultivars|facts|fruitly\/collection|places|registry|traits)\.ts$/.test(id))return 'species'
          if(id.endsWith('/src/engine/fruitly/records.ts'))return 'fruitly-stations'
          if(id.endsWith('/three/build/three.core.js'))return 'three-core'
          if(id.endsWith('/three/build/three.module.js')||id.endsWith('/three/examples/jsm/controls/OrbitControls.js'))return 'three-webgl'
        }
      }}
    }
  }
})
