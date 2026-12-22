import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import {mount} from './studio.js'
const studio=document.getElementById('studio')!
mount(studio).catch(error=>{
  console.error(error)
  const message=document.createElement('p')
  message.style.cssText='max-width:460px;margin:20vh auto;padding:28px;color:#233b2c;font:18px/1.55 "DM Sans Variable",sans-serif'
  message.textContent='Fruitly could not open the specimen. Check that WebGL 2 is enabled, then reload the studio.'
  studio.replaceWith(message)
})
