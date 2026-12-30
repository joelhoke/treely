import {icon as treelyIcon} from '../src/icons.js'
import brand from './fruitly.svg'
const paths:Record<string,string>={
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 compare:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>',
 cross:'<path d="M4 14a8.5 8.5 0 0 1 12-10M20 10a8.5 8.5 0 0 1-12 10M2 19 22 5M10 19l1 2m2-4 2 3m1-5 2 2"/>',
 blade:'<path d="M3 21 21 3M7 5v4M5 7h4M18 15v6m-3-3h6"/>',
 flip:'<path d="M12 3v3m0 5v2m0 5v3M8 18H3L8 6zM16 18h5L16 6Z"/>',
 sheet:'<path d="m2 11 10-6 10 6-10 6zM2 15l10 6 10-6"/>',
 wind:'<path d="M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h10a3 3 0 1 1-3 3"/>',
 rain:'<path d="M12 2Q5 11 5 14a7 7 0 0 0 14 0q0-3-7-12Z"/>',
 temp:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Zm3-5v8"/><circle cx="12" cy="17" r="1.4" fill="currentColor"/>',
 cycle:'<path d="M4 10a8.5 8.5 0 0 1 15-4l2 3m0-6v6h-6M20 14a8.5 8.5 0 0 1-15 4l-2-3m0 6v-6h6"/>',
 link:'<path d="m10 13 4-4M8 9l4-4a5 5 0 1 1 7 7l-3 3M16 15l-4 4a5 5 0 1 1-7-7l3-3"/>'
}
export const icon=(name:string,w=18)=>paths[name]?'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>':treelyIcon(name,w)
export const btn=(id:string,name:string,label:string,text='',className='circle')=>'<button type="button" id="'+id+'" class="'+className+'" title="'+label+'" aria-label="'+label+'">'+icon(name)+(text?'<span>'+text+'</span>':'')+'</button>'
const dash=(id:string,label:string,min:number,max:number,step:number,help:string)=>'<label title="'+help+'"><span>'+label+'</span><output id="'+id+'Value"></output><input type="range" id="'+id+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="0"></label>'
export const pane=(n:number)=>`<section class="pane" id="pane${n}">
  <div class="framing">
    <div class="paneHead" id="head${n}"></div>
    <div class="releaseNote" id="releaseNote${n}" hidden></div>
    <div class="scale mono"></div>
  </div>
</section>`
export function layout(embedded:boolean){
 return `<div id="fruitly" class="${embedded?'embedded':''}">
 <div id="app" data-setting="terrarium" data-theme="dark">
  <div id="views">${pane(0)}</div>
  <div id="shade"></div>
  <header>
    ${embedded?btn('back','back','Return to Treely','','glass circle'):''}
    <div class="brand"><img src="${brand}" alt="">Fruitly</div>
    <div class="separator"></div>
    <button id="atlas" class="light-btn" aria-expanded="false">${icon('grid')}Varieties${icon('down',14)}</button>
    <div class="spacer"></div>
    <div class="view-options">
      <div id="setting" class="glass" role="group" aria-label="Study views">
        ${btn('single','leaf','Single specimen','Specimen','')}${btn('compare','compare','Compare seasons','Compare','')}
      </div>
      <div id="appearance" class="glass" role="group" aria-label="Appearance">
        ${btn('lightMode','daylight','Light mode','','')}${btn('darkMode','moon','Dark mode','','')}
      </div>
    </div>
    <div class="spacer"></div>
    <div class="toolbar glass">
      <button id="lighting" aria-label="Lighting" aria-expanded="false"></button>
      <span></span>
      <button id="seedMenu" aria-label="Individual seed" aria-expanded="false">${icon('seed')}<span>Seed <b id="seedValue"></b></span></button>
    </div>
    ${btn('export','export','Export study','Export','glass')}
    ${btn('fullscreen','full','Fullscreen (F)','','glass circle')}
  </header>
  <div id="sync" class="floating glass" hidden><button id="byDate">Same date</button><button id="byStage">Same stage</button></div>
  <div id="zoom" class="glass">
    ${btn('in','plus','Zoom in')}${btn('out','minus','Zoom out')}<div></div>${btn('fit','reset','Reset camera (R)')}
  </div>
  <footer>
    <div class="caption">
      <div class="species-id">
        ${btn('prevVariety','left','Previous variety')}
        <span class="mono" id="index"></span>
        ${btn('nextVariety','right','Next variety')}
        <button id="season" class="glass" aria-label="Growing season" aria-expanded="false"><i></i><span id="seasonName"></span>${icon('down',14)}</button>
        <span id="mobileSize" class="mono"></span>
      </div>
      <div id="names" aria-live="polite"><h1 id="name"></h1><div class="sub"><em id="latin"></em>${btn('viewTree','leaf','View on tree','View on tree','pill glass')}<span id="region">${icon('pin',15)}<span id="placeName"></span></span></div></div>
    </div>
    <div id="stats"><div id="dimensions" class="measurements">
      <div id="sizeMetric"><small id="sizeLabel">Diameter</small><strong id="size"></strong></div>
      <div id="massMetric"><small id="massLabel">Mass</small><strong id="mass"></strong></div>
      <div><small>Date</small><strong id="today"></strong></div>
    </div></div>
    <div class="controls">
      <button id="lifecycle" class="primary" title="Play lifecycle (Space)" aria-controls="timeline">${icon('play',21)}<span>Play lifecycle</span></button>
      <button id="mature" class="pill" hidden>Play a mature example</button>
      <div id="timeline" hidden>
        ${btn('play','play','Play development')}
        <button id="stageInfo" aria-label="Choose a stage" aria-expanded="false"><span id="stage"></span>${icon('down',13)}</button>
        <div id="track"><div class="ruler"></div><input id="time" type="range" min="0" max="6000" step="1" aria-label="Specimen timeline"><div id="jumps"></div></div>
        <button id="replay" title="Play from the beginning" aria-label="Play from the beginning">${icon('cycle',16)}<span id="replayLabel">Replay</span></button>
        <button id="speed"  title="Playback speed" aria-label="Playback speed">1×</button>
        <div class="separator"></div>
      </div>
      ${btn('section','cross','Section (S)','Section','action')}
      <button type="button" id="notes" class="action" aria-label="Inspect" aria-expanded="false" aria-controls="panel" aria-keyshortcuts="I" title="Inspect (I)">${icon('inspect')}<span>Inspect</span></button>
    </div>
  </footer>
  <aside id="slice" class="sheet" aria-label="Section plane" hidden>
    <div class="sheetTitle"><h2 id="cutTitle">Slice specimen</h2>${btn('hideCut','close','Hide plane controls')}</div>
    <p id="cutPrompt">Swipe across the fruit to cut it, or choose a preset.</p>
    <div class="choices presets">
      <button id="long">${icon('cross',16)} Lengthwise</button>
      <button id="across">${icon('cross',16)} Across</button>
    </div>
    <div id="editCut" hidden>
      <div class="adjust">
        ${dash('tilt','Tilt',-90,90,.1,'Lean the cut toward or away from the stem')}
        ${dash('angle','Rotation',-180,180,.1,'Turn the cut around the stem axis')}
        ${dash('depth','Depth',-98,98,.1,'Move the cut through the center')}
      </div>
      <div class="cutActions">
        ${btn('guide','sheet','Show cutting plane','Plane','pill')}
        ${btn('flip','flip','Keep the opposite half','Flip','pill')}
        ${btn('align','inspect','Face cut','Face cut','pill')}
      </div>
    </div>
    <div class="ends">
      ${btn('again','blade','Swipe another cut','Slice again','pill primary')}
      <button id="off" class="pill">Clear cut</button>
    </div>
  </aside>
  <div id="cover" hidden></div>
  <aside id="panel" role="dialog" aria-labelledby="panelName" hidden>
    <div class="panel-head"><div id="panelIdentity"><h2 id="panelName"></h2><em id="panelTaxon" hidden></em></div>
      <div class="libraryBar"><input id="librarySearch" type="search" placeholder="Search fruit or variety" aria-label="Search by common, scientific or variety name">
      <div id="libraryKinds" role="group" aria-label="Specimen type">
        <button data-library="all" aria-pressed="true">All</button><button data-library="fruit" aria-pressed="false">Fruit</button><button data-library="cone" aria-pressed="false">Cones</button>
      </div><span id="found" role="status"></span></div>
      ${btn('dismiss','close','Close panel')}
    </div>
    <div id="collection" hidden><div id="cards"></div></div>
    <div id="seedOptions" hidden>
      <p>Use the same seed to follow this individual through different seasons.</p>
      <form id="seedForm"><div class="entry"><input type="number" id="seed" min="0" max="4294967295" step="1" aria-label="Specimen seed" required></div><button id="applySeed" type="submit" class="primary pill">Apply</button></form>
      ${btn('shuffle','shuffle','Generate another individual','Random individual','pill')}
    </div>
    <div id="environment" hidden>
      <label class="setting">Location <select id="place" aria-label="Growing location"></select></label>
      <label class="setting" id="seasonLine">Season <select id="year" aria-label="Growing season"></select></label>
      <div id="weather" class="data"></div>
      <div class="wide"><button class="pill" id="regen" hidden>${icon('cycle',15)} Weather</button><button class="pill primary" id="nextCrop">${icon('cycle',15)} New crop</button></div>
    </div>
    <div id="lightingOptions" hidden><div id="lights"></div>${btn('wind','wind','Toggle breeze','Breeze','pill')}</div>
    <div id="drawer"></div>
  </aside>
  <output id="notice" role="status" hidden></output>
 </div>
 </div>`
}
