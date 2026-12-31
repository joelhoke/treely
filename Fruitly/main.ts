import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
const studio=document.getElementById('studio')!
async function start(){
  const params=new URLSearchParams(location.search)
  if(!import.meta.env.VITE_TREELY_URL&&params.get('treely')==='1'){
    const {default:html}=await import('../index.html?raw')
    const shell=new DOMParser().parseFromString(html,'text/html')
    document.title=shell.title
    studio.replaceWith(shell.querySelector('#app')!)
    await import('../src/main.js')
    return
  }
  // The default Gala uses station data. Start it alongside the renderer,
  // while variety links let prepareWeather choose the appropriate archive.
  const [{mount}]=await Promise.all([
    import('./studio.js'),
    !params.has('variety')&&!params.has('treeVariety')?import('../src/engine/fruitly/records.js'):undefined
  ])
  await mount(studio)
}
start().catch(error=>{
  console.error(error)
  const message=document.createElement('p')
  message.style.cssText='max-width:460px;margin:20vh auto;padding:28px;color:#233b2c;font:18px/1.55 "DM Sans Variable",sans-serif'
  message.textContent='Fruitly could not open the specimen. Check that WebGL 2 is enabled, then reload the studio.'
  document.body.replaceChildren(message)
})
