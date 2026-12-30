// Center the current row in the area below the sticky controls. Measure the
// live grid because labels wrap, filters change height and Fruitly is in a
// shadow root. Only scroll the panel, leaving keyboard focus on the search.
export function revealCurrentCard(panel:HTMLElement){
  const card=panel.querySelector<HTMLElement>('.card[aria-current="true"]')
  if(!card?.getClientRects().length)return
  const header=panel.querySelector<HTMLElement>('.panel-head')!
  const center=()=>{
    const box=card.getBoundingClientRect()
    const top=header.getBoundingClientRect().bottom
    const bottom=panel.getBoundingClientRect().bottom
    panel.scrollTop+=(box.top+box.bottom-top-bottom)/2
  }
  center()
  // A cold font load can change the height of every preceding row.
  if(document.fonts.status==='loading'){
    const top=panel.scrollTop
    void document.fonts.ready.then(()=>{
      if(panel.scrollTop===top&&card.getClientRects().length&&card.getAttribute('aria-current')==='true')center()
    })
  }
}
