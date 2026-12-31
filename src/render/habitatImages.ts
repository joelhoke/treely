// Vite expands this URL into the entire plate manifest. Keep it out of the
// terrarium's startup code, while preserving relative URLs for library users.
export function habitatImage(id:string){
  return new URL(`./bakes/habitat/${id}.webp`,import.meta.url)
}
