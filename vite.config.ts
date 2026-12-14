import {defineConfig} from 'vite'

// Keep the rendering runtime cacheable across catalog and presentation edits.
export default defineConfig({
  build:{
    rollupOptions:{
      output:{
        manualChunks(id){
          if(id.endsWith('/three/build/three.core.js'))return 'three-core'
          if(id.endsWith('/three/build/three.module.js'))return 'three-webgl'
        }
      }
    }
  }
})
