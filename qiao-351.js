/* Only 永和七年 uses the paired plates. Screen boxes identify printed labels,
   not administrative seats. The right-hand plate retains its original text. */
(() => {
  'use strict';
  const panel = document.getElementById('qiao351');
  const available = new Map();
  const west = {file:'map-289.svg', width:6000, height:5850};
  const east = {file:'map-351-qiao.svg', width:3600, height:2900};
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const find = selector => panel.querySelector(selector);
  let left, right, records, selected, revision = 0, starting;
  const levels = {state:'僑州',prefecture:'僑郡',county:'僑縣'};

  async function lookup(origin) {
    const frame = window.AtlasPlateFrames.frameFor(west.file);
    if (origin.kind === 'none') return null;
    if (origin.kind === 'county') {
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      const path=window.JIN_MAP_VIEW.paths(origin.geometry, coords=>{
        const [x,y]=frame.project(coords);
        x0=Math.min(x0,x); x1=Math.max(x1,x);
        y0=Math.min(y0,y); y1=Math.max(y1,y);
        return [x,y];
      });
      return {paths:[path],clip:frame.clip,box:[x0,y0,x1,y1]};
    }
    // Resolve the source year before the ID. The 308 濟陽 from 陳留 and the
    // 289 region around 定陶 have different identities despite their captions.
    const year=origin.year;
    if (!available.has(year)) {
      const pending=import('./data/atlas-registration/jin-model.mjs?v=20261212b')
        .then(model=>model.loadMap(year===351?'eastern-jin':'western-jin',year))
        .then(data=>window.RegisteredMapView.targetIndex(data.features))
        .catch(error=>{ available.delete(year); throw error; });
      available.set(year,pending);
    }
    const target=(await available.get(year))(origin.code,origin.kind,frame);
    if (!target) throw new Error('無法對應原籍界線');
    const {x,y,spanX,spanY}=target;
    return {...target,box:[(x-spanX/2)*west.width,(y-spanY/2)*west.height,
      (x+spanX/2)*west.width,(y+spanY/2)*west.height]};
  }

  function paneMarkup(side, date, subtitle) {
    return '<section class="q351-map" data-side="'+side+'"><header><h3>'+date+'</h3><span>'+subtitle+'</span>'+
      '<div>'+(side==='east'?'<button type="button" data-zoom="cluster" title="放大京口、建康與廣陵一帶">揚徐局部</button>':'')+
      '<button type="button" data-zoom="out" aria-label="'+date+'縮小">−</button>'+
      '<button type="button" data-zoom="fit" title="恢復本幅全圖">全圖</button>'+
      '<button type="button" data-zoom="in" aria-label="'+date+'放大">＋</button></div></header>'+
      '<div class="q351-view" tabindex="0" role="region" aria-label="'+date+'，可用方向鍵平移，加減鍵縮放">'+
      '<div class="q351-sheet"><img draggable="false" alt="'+date+'完整地圖"><svg aria-hidden="true"></svg></div>'+
      '<span class="q351-loading">正在載入全圖…</span></div></section>';
  }

  function createPane(side,plate) {
    const pane = find('[data-side="'+side+'"]');
    const q = selector=>pane.querySelector(selector);
    const view=q('.q351-view'), sheet=q('.q351-sheet'), image=q('img'), overlay=q('svg');
    const {width,height}=plate;
    const fitButton=q('[data-zoom="fit"]');
    overlay.setAttribute('viewBox','0 0 '+width+' '+height);
    const message=q('.q351-loading');
    image.onload=()=>{message.hidden=true;};
    image.onerror=()=>{message.hidden=false;message.textContent='圖幅載入失敗，點此重試';message.onclick=()=>{image.src=image.src;};};
    const item=window.RESEARCH_MAPS.find(m=>m.file.endsWith('/'+plate.file));
    image.src=item.file+(item.revision?'?v='+encodeURIComponent(item.revision):'');
    let zoom=1, scale=1, x=0, y=0, cx=width/2, cy=height/2, drag=null;
    function fitScale() { return Math.min(view.clientWidth/width,view.clientHeight/height); }
    function paint() {
      const w=view.clientWidth,h=view.clientHeight;
      if (!w||!h) return;
      scale=fitScale()*zoom;
      const place=(center,extent,size)=>extent<=size?(size-extent)/2:clamp(size/2-center*scale,size-extent,0);
      x=place(cx,width*scale,w); y=place(cy,height*scale,h);
      cx=(w/2-x)/scale; cy=(h/2-y)/scale;
      sheet.style.width=width*scale+'px';
      sheet.style.height=height*scale+'px';
      sheet.style.transform='translate('+x+'px,'+y+'px)';
      fitButton.textContent=zoom===1?'全圖':Math.round(zoom*100)+'%';
      q('[data-zoom="out"]').disabled=zoom<=1;
      q('[data-zoom="in"]').disabled=zoom>=48;
    }
    function reset() {zoom=1;cx=width/2;cy=height/2;paint();}
    function focus([x0,y0,x1,y1],label=false) {
      cx=(x0+x1)/2;cy=(y0+y1)/2;
      const wanted=label?Math.min(2.2,view.clientWidth*.78/(x1-x0)):
        Math.min(view.clientWidth*.64/(x1-x0),view.clientHeight*.64/(y1-y0));
      zoom=clamp(wanted/fitScale(),1,48);
      paint();
    }
    function adjust(factor,atX=0,atY=0) {
      const next=clamp(zoom*factor,1,48);
      cx+=atX/scale*(1-zoom/next);cy+=atY/scale*(1-zoom/next);
      zoom=next;paint();
    }
    q('[data-zoom="out"]').onclick=()=>adjust(1/1.5);
    q('[data-zoom="in"]').onclick=()=>adjust(1.5);
    fitButton.onclick=reset;
    if(side==='east')q('[data-zoom="cluster"]').onclick=()=>{
      cx=2360;cy=826;
      zoom=clamp(Math.min(view.clientWidth/408,view.clientHeight/365)/fitScale(),1,48);
      paint();
    };
    const point=e=>{
      const rect=view.getBoundingClientRect();
      return [e.clientX-rect.left,e.clientY-rect.top];
    };
    function hit(e) {
      if(side!=='east'||!records) return null;
      const [u,v]=point(e),px=(u-x)/scale,py=(v-y)/scale;
      return records.places.find(({box:[a,b,c,d]})=>px>=a&&px<=c&&py>=b&&py<=d);
    }
    view.addEventListener('wheel',e=>{
      if (!e.ctrlKey&&!e.metaKey&&document.activeElement!==view) return;
      e.preventDefault();
      const [u,v]=point(e);
      adjust(Math.exp(-clamp(e.deltaY,-140,140)*.0038),u-view.clientWidth/2,v-view.clientHeight/2);
    },{passive:false});
    view.addEventListener('keydown',e=>{
      const arrows={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(arrows[e.key]){
        cx+=arrows[e.key][0]*75/scale;cy+=arrows[e.key][1]*75/scale;paint();
      }else if (['+','=','-'].includes(e.key)) adjust(e.key==='-'?1/1.5:1.5);
      else if(e.key==='0')reset();
      else return;
      e.preventDefault();
    });
    view.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary||e.target===message)return;
      view.focus({preventScroll:true});
      view.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,u:e.clientX,v:e.clientY,cx,cy};
    });
    view.addEventListener('pointermove',e=>{
      if(!drag) {
        const spot=hit(e);
        view.style.cursor=spot?'pointer':zoom>1?'grab':'zoom-in';
        view.title=spot?spot.label+' · '+spot.host:'雙擊放大，拖曳平移';
        return;
      }
      if(e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.u,dy=e.clientY-drag.v;
      if(!drag.moved && Math.hypot(dx,dy)<4)return;
      drag.moved=true;cx=drag.cx-dx/scale;cy=drag.cy-dy/scale;
      view.style.cursor='grabbing'; paint();
    });
    view.addEventListener('pointerup',e=>{
      if(e.pointerId!==drag?.id)return;
      const click=!drag.moved;
      drag=null;
      if(!click)return;
      const spot=hit(e);
      if(spot)select(spot);
    });
    view.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
    view.addEventListener('dblclick',e=>{
      if(hit(e))return;
      const [u,v]=point(e);
      adjust(2,u-view.clientWidth/2,v-view.clientHeight/2);
    });
    new ResizeObserver(paint).observe(view);
    paint();
    return {overlay,reset,focus};
  }

  function listPlaces() {
    const term=find('input').value.trim().replace(/[\s·]/g,'');
    const selectBox=find('select');
    selectBox.replaceChildren();
    let total=0;
    for(const [level,group] of Object.entries(levels)){
      const rows=records.places.filter(p=>p.level===level&&
        [p.label,p.name,p.host,p.alias].some(t=>t.replace(/[\s·]/g,'').includes(term)));
      if(!rows.length)continue;
      const opt=document.createElement('optgroup');
      opt.label=group+' · '+rows.length+' 處';
      for(const p of rows)opt.append(new Option(p.label+' · '+p.host,p.id));
      selectBox.append(opt);
      total+=rows.length;
    }
    selectBox.insertBefore(new Option(total?'選擇僑置地名（'+total+' 處）':'未找到相符地名',''),selectBox.firstChild);
    selectBox.value=selected&&[...selectBox.options].some(o=>o.value===selected.id)?selected.id:'';
    selectBox.disabled=!total;
  }

  function clear() {
    revision++;selected=null;
    left.overlay.replaceChildren();right.overlay.replaceChildren();
    left.reset();right.reset();
    find('input').value='';
    if(records)listPlaces();
    find('.q351-origin').textContent='左圖顯示原籍。借用其他年份的界線會標出年份，虛線縣界為擬合。';
    find('.q351-host').textContent='點右圖帶下劃線的僑置名稱，或從上方選取。可雙擊放大、拖曳平移。';
  }

  function explain(node,heading,body) {
    const strong=document.createElement('strong');
    strong.textContent=heading;
    node.replaceChildren(strong,document.createTextNode(body));
  }

  async function select(spot) {
    const request=++revision;
    selected=spot;
    const origin=records.origins[spot.entity], status=find('.q351-origin');
    if(![...find('select').options].some(o=>o.value===spot.id)){find('input').value='';listPlaces();}
    find('select').value=spot.id;
    const [a,b,c,d]=spot.box;
    const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
    for(const [k,v] of Object.entries({x:a-1,y:b-1,width:c-a+2,height:d-b+2,rx:1.2,
      fill:'#efaf31','fill-opacity':.23,stroke:'#952641','stroke-width':1.8,'vector-effect':'non-scaling-stroke'}))rect.setAttribute(k,v);
    right.overlay.replaceChildren(rect);right.focus(spot.box,true);
    explain(find('.q351-host'),spot.label+' · '+spot.host,spot.detail);
    left.overlay.replaceChildren();
    if(origin.kind==='none'){
      left.reset();
      explain(status,origin.label+' · 暫無可繪界線',origin.note);
      return;
    }
    const borrowed=origin.year!==289;
    const caption=(borrowed?'借用 '+origin.year+' 年界':'289 年')+' · '+origin.label+(origin.kind==='county'?'（擬合縣界）':'');
    explain(status,caption,'正在載入原籍範圍…');
    try {
      const target=await lookup(origin);
      if(request!==revision)return;
      window.RegisteredMapView.paintArea(left.overlay,{...target,id:spot.entity});
      left.overlay.classList.toggle('q351-fitted',origin.kind==='county');
      left.overlay.classList.toggle('q351-borrowed',borrowed);
      left.focus(target.box);
      explain(status,caption,origin.note||(borrowed?'僅疊加所選地區的參考界線，底圖仍為太康十年。':'依太康十年圖所繪轄境。'));
    } catch(error) {
      if(request!==revision)return;
      left.reset();explain(status,caption,'界線未能載入。');
      const retry=document.createElement('button');
      retry.type='button';retry.textContent='重試';retry.onclick=()=>select(spot);status.append(retry);
    }
  }

  async function prepare() {
    const status=find('.q351-host');
    try{
      const response=await fetch('data/atlas-registration/qiao-351.json?v=20261212c');
      if(!response.ok)throw new Error('僑置名錄未載入');
      records=await response.json();
      listPlaces();
      find('input').disabled=false;
      const initial=new URLSearchParams(location.search).get('qiao');
      const spot=records.places.find(p=>p.id===initial||p.entity===initial);
      if(spot&&!panel.hidden)select(spot);
    }catch(error){
      starting=null;
      status.textContent='僑置名錄載入失敗。';
      const retry=document.createElement('button');
      retry.type='button';retry.textContent='重試';
      retry.onclick=()=>{clear();starting=prepare();};status.append(retry);
    }
  }

  function build() {
    panel.innerHTML='<div class="q351-tools"><h2>僑置與原籍</h2>'+
      '<input type="search" aria-label="搜尋僑名或寄治地" placeholder="搜尋僑名或寄治地" disabled>'+
      '<select aria-label="選擇僑州、僑郡、僑縣及寄治地" disabled><option>正在載入名錄…</option></select>'+
      '<button type="button" data-action="reset">雙圖復位</button>'+
      '<button type="button" data-action="single">單圖</button>'+
      '<button type="button" data-action="expand" aria-pressed="false">全螢幕</button></div>'+
      '<div class="q351-pair">'+paneMarkup('west','西晉 · 太康十年','289 年　原籍')+
      paneMarkup('east','東晉 · 永和七年','351 年　僑置')+'</div>'+
      '<div class="q351-info" aria-live="polite"><p class="q351-origin"></p><p class="q351-host"></p></div>';
    left=createPane('west',west);right=createPane('east',east);
    find('input').oninput=listPlaces;
    find('input').onkeydown=e=>{
      if(e.key!=='Enter'||e.isComposing)return;
      const first=find('select').options[1];
      if(first) select(records.places.find(p=>p.id===first.value));
    };
    find('select').onchange=e=>{
      const spot=records.places.find(p=>p.id===e.target.value);
      if(spot)select(spot);else clear();
    };
    find('[data-action="reset"]').onclick=clear;
    find('[data-action="single"]').onclick=()=>show(false);
    const expand=find('[data-action="expand"]');
    expand.onclick=()=>{
      const on=panel.classList.toggle('q351-wide');
      document.body.classList.toggle('q351-reading',on);
      expand.textContent=on?'退出全螢幕':'全螢幕';
      expand.setAttribute('aria-pressed',String(on));
    };
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&panel.classList.contains('q351-wide'))expand.click();
    });
  }

  function show(on) {
    if(panel.hidden===!on)return;
    if(!on&&panel.classList.contains('q351-wide'))find('[data-action="expand"]').click();
    panel.hidden=!on;
    document.getElementById('mapPane').classList.toggle('q351-active',on);
    if(!on){revision++;return;}
    if(!left)build();
    clear();
    if(!records&&!starting)starting=prepare();
  }
  window.Qiao351={update(dynasty,year,layout){
    const eligible=dynasty==='eastern-jin'&&year===351;
    document.getElementById('mapLayoutCaption').textContent=eligible?'全圖對照':'專覽地圖';
    show(eligible&&layout==='map');
  }};
})();
