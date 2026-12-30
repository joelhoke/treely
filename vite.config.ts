import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'

// Keep the rendering runtime cacheable across catalog and presentation edits.
export default defineConfig({
  // Serve the same root files in development and in the static distribution.
  plugins:[{
    name:'treely-licenses',
    configureServer(server){
      // Vite otherwise tries to parse the extensionless LICENSE as JavaScript.
      server.middlewares.use((req,res,next)=>{
        if(req.url?.split('?')[0]!=='/LICENSE')return next()
        res.setHeader('Content-Type','text/plain; charset=utf-8')
        res.end(readFileSync(new URL('LICENSE',import.meta.url)))
      })
    },
    generateBundle(){
      for(const fileName of ['LICENSE','EXPORT_LICENSE.md','THIRD_PARTY_NOTICES.md']){
        this.emitFile({type:'asset',fileName,source:readFileSync(new URL(fileName,import.meta.url))})
      }
    }
  }],
  build:{
    // Habitat images load only when a tree enters that setting.
    assetsInlineLimit:file=>file.includes('/bakes/habitat/')?false:undefined,
    rollupOptions:{
      output:{
        manualChunks(id){
          // The species records are a shared, data-heavy dependency of the
          // engine, search and narrative. Cache them separately from the UI.
          if(/\/src\/engine\/(additions|allometry|catalog|cultivars|facts|fruitly\/collection|places|registry|traits)\.ts$/.test(id))return 'species'
          if(id.endsWith('/src/engine/fruitly/records.ts'))return 'fruitly-stations'
          if(id.endsWith('/three/build/three.core.js'))return 'three-core'
          if(id.endsWith('/three/build/three.module.js')||id.endsWith('/three/examples/jsm/controls/OrbitControls.js'))return 'three-webgl'
        }
      }
    }
  }
})
