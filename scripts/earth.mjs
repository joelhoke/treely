// Offline cartography only. See DATA.md for Natural Earth sources and versions.
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const width=4096,height=width/2
const land=createCanvas(width,height).getContext('2d')
land.fillStyle=land.strokeStyle='white'
for(const name of ['ne_10m_land','ne_10m_minor_islands']){
  const data=execFileSync('unzip',['-p','.cache/'+name+'.zip',name+'.shp'],{maxBuffer:64*1024*1024})
  // Polygon Shapefile. The record header is big-endian. Part offsets
  // and unprojected WGS84 coordinates in the payload are little-endian.
  let count=0
  for(let pos=100;pos<data.length;){
    const bytes=data.readUInt32BE(pos+4)*2
    pos+=8
    if(data.readUInt32LE(pos)!==5)throw Error('Expected Natural Earth polygons')
    const parts=data.readUInt32LE(pos+36),n=data.readUInt32LE(pos+40),offset=pos+44+4*parts
    if(n*16+offset>pos+bytes)throw Error('Truncated polygon')
    let next=0,left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    function island(){
      if(right-left<1.6&&bottom-top<1.6&&left<Infinity){
        // A cartographic minimum, including isolated islets that are
        // smaller than one texel after equirectangular projection.
        const x=(left+right)/2,y=(top+bottom)/2
        land.fillRect(x-.86,y-.86,1.72,1.72)
      }
    }
    land.beginPath()
    for(let j=0;j<n;j++){
      const x=(180+data.readDoubleLE(offset+16*j))*width/360
      const y=(90-data.readDoubleLE(offset+16*j+8))*height/180
      if(next<parts&&j===data.readUInt32LE(pos+44+4*next)){
        if(next){land.closePath();island()}
        left=right=x;top=bottom=y
        land.moveTo(x,y);next++
      }else{
        land.lineTo(x,y)
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
      }
    }
    land.closePath()
    island()
    land.fill('evenodd')
    // Retain small ocean islands at texture resolution.
    land.lineWidth=name.includes('minor')?1.25:.46
    land.lineJoin='round'
    land.stroke()
    pos+=bytes;count+=parts
  }
  console.log(name,count,'rings')
}
const ctx=createCanvas(width,height).getContext('2d')
ctx.drawImage(await loadImage('.cache/relief.png'),0,0,width,height)
const coverage=land.getImageData(0,0,width,height).data
const raster=ctx.getImageData(0,0,width,height),pixels=raster.data
for(let i=0;i<pixels.length;i+=4){
  const ink=coverage[i+3]/255
  const relief=Math.max(-73,Math.min(42,(pixels[i]-192)*.64))
  pixels[i]=43+ink*(113+relief)
  pixels[i+1]=83+ink*(92+relief)
  pixels[i+2]=94+ink*(43+.83*relief)
  pixels[i+3]=255
}
ctx.putImageData(raster,0,0)
mkdirSync('public/globe',{recursive:true})
writeFileSync('public/globe/earth.webp',ctx.canvas.toBuffer('image/webp',91))
