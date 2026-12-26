// Shared by the offline renderer, the score and the MP4 verifier.
export const fps=30
export const duration=21
export const frames=duration*fps
export const bloomStart=17.5
// The cut on the offbeat at 8.25 s falls between two 30 fps samples.
// Snap once for the shutter, title and camera so it stays a hard cut.
export const details=[
  {key:'jackfruit',name:'Jackfruit',start:225,end:248},
  {key:'rambutan',name:'Rambutan',start:248,end:270},
  {key:'sycamore',name:'American sycamore',start:270,end:300},
  {key:'banksia',name:'Old man banksia',start:300,end:330}
]
export const detailStart=details[0].start
