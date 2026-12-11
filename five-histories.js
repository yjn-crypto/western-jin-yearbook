/* Annual evidence is linked by year. No changes to the administrative snapshots. */
(() => {
  'use strict';
  const source=window.FiveHistoryData, index=window.FIVE_HISTORY_INDEX;
  const panel=document.getElementById('fiveHistories');
  if(!panel || !source || !index)return;
  const params=new URLSearchParams(location.search);
  const initialYear=Number(params.get('year'));
  let requested=params.get('record'), opening=params.has('sources')||!!requested;
  const names={'晋书':'晉書','宋书':'宋書','南齐书':'南齊書','梁书':'梁書','陈书':'陳書',
    '原文明载':'原文明載','上下文系年':'上下文繫年','事件推年':'事件推年',
    '州郡县沿革':'州郡縣沿革','都督辖区':'都督轄區','封爵与封国':'封爵與封國',
    '土断与户籍':'土斷與戶籍','地方官制':'地方官制','地方治理':'地方治理','边地建置':'邊地建置'};
  const display=s=>names[s]||s;
  const normal=s=>[...s].map(c=>index.cm[c]||c).join('').toLowerCase();
  const el=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  const link=(label,url)=>{
    const a=el('a','',label);a.href=url;return a;
  };
  const btn=(label,action)=>{
    const button=el('button','',label);button.type='button';button.onclick=action;return button;
  };
  const select=(label,options)=>{
    const node=el('select');
    node.setAttribute('aria-label',label);
    node.append(new Option(label,''),...options.map(x=>new Option(display(x),x)));
    return node;
  };
  let year=null,records=null,mode='single',generation=0,pending=false;
  const summary=el('summary'), counts=el('span','fh-counts');
  summary.append(el('strong','','本年五史記載'),counts);
  const wrap=el('div','fh-content'),modes=el('div','fh-modes'),filters=el('div','fh-filters');
  const single=btn('',()=>switchMode('single')),events=btn('',()=>switchMode('events'));
  const ranges=link('時段線索 ↗',''),all=link('五史聯檢 ↗','five-histories.html');
  modes.append(single,events,ranges,all);
  const query=el('input');query.type='search';query.placeholder='地名、人名、條號或原文';
  query.setAttribute('aria-label','檢索本年五史');
  const book=select('全部書目',index.books),topic=select('全部主題',index.tags);
  const clear=btn('清除',()=>{clearFilters();render();});
  filters.append(query,book,topic,clear);
  const message=el('p','fh-message'),list=el('div','fh-list');
  message.setAttribute('role','status');
  const foot=el('p','fh-foot','同事異載分列，條數不等於政區變動數。段句編號沿用原彙編。');
  foot.append(link('編例與底本','five-histories.html#edition'));
  wrap.append(modes,filters,message,list,foot);
  panel.replaceChildren(summary,wrap);
  function clearFilters(){query.value='';book.value='';topic.value='';}
  function switchMode(next){mode=next; render();}
  function selectedModes(){
    single.setAttribute('aria-pressed',String(mode==='single'));
    events.setAttribute('aria-pressed',String(mode==='events'));
  }
  function card(r){
    const node=el('article','fh-item');node.dataset.record=r.rid;
    const line=el('div','fh-line');
    line.append(el('b','',[r.era,r.ctx&&r.ctx+'（承前）',r.md].filter(Boolean).join('　')||r.when+' 年'),
      el('span','fh-kind',display(r.kind)));
    if(r.flag||r.risk)line.append(el('span','fh-flag',(r.risk?'優先校讀 ':'')+r.flag));
    const by=el('p','fh-source','《'+display(r.book)+'》卷'+r.v+'　'+r.sec+' · 第'+r.p+'段第'+r.a+(r.b!==r.a?'—'+r.b:'')+'句');
    const quote=el('blockquote','',r.quote);
    node.append(line,by,quote);
    if(r.compare)node.append(el('p','fh-compare',r.compare));
    const extra=el('details','fh-detail');
    extra.append(el('summary','','繫年依據與原條'));
    const content=el('div');
    content.append(el('p','fh-why',[r.raw,r.why].filter(Boolean).join('　')));
    const full=el('p','fh-whole'),pos=r.whole.indexOf(r.quote);
    if(pos<0)full.textContent=r.whole;
    else full.append(r.whole.slice(0,pos),el('mark','',r.quote),r.whole.slice(pos+r.quote.length));
    const refs=el('div','fh-links');
    refs.append(link('聯檢 '+r.rid,'five-histories.html?record='+encodeURIComponent(r.rid)));
    if(r.source){
      const original=link('原卷 ↗',r.source);
      original.target='_blank';original.rel='noopener noreferrer';refs.append(original);
    }else refs.append(el('span','','原電子本'));
    content.append(full,refs);extra.append(content);
    const meta=el('div','fh-meta');
    meta.append(el('small','',r.tags.split('、').map(display).join(' · ')),extra);
    node.append(meta);
    return node;
  }
  function render(focusId){
    selectedModes();
    if(!records)return;
    const group=mode==='events'?'事件推年':'单年材料';
    const terms=normal(query.value.trim()).split(/\s+/).filter(Boolean);
    const matches=records.filter(r=>r.group===group && (!book.value||r.book===book.value) &&
      (!topic.value||r.tags.split('、').includes(topic.value)) && terms.every(term=>r.search.includes(term)));
    const detail=mode==='events'?'由事件推算參照年，行政行為未必發生在本年。':'原文明載或可據上下文繫年。';
    message.textContent=year+' 年 · '+matches.length+' 條　'+detail;
    list.replaceChildren();
    const indexOfTarget=focusId ? matches.findIndex(r=>r.rid===focusId) : -1;
    if(!matches.length){
      list.append(el('p','fh-empty',book.value||topic.value||terms.length?'篩選後無相符材料。':'本年此類暫無材料，可另查時段線索。'));
      return;
    }
    let shown=0;
    function append(limit){
      const batch=document.createDocumentFragment();
      while(shown<Math.min(limit,matches.length)){
        const item=card(matches[shown]);
        if(shown===indexOfTarget){
          item.classList.add('fh-target');
          item.querySelector('details').open=true;
          requestAnimationFrame(()=>{if(item.isConnected)item.scrollIntoView({block:'center'});});
        }
        batch.append(item);shown++;
      }
      if(shown<matches.length){
        const more=btn('再讀 '+Math.min(matches.length-shown,12)+' 條（餘 '+(matches.length-shown)+' 條）',()=>{
          more.remove();append(shown+12);
        });
        more.className='fh-more';batch.append(more);
      }
      list.append(batch);
    }
    append(Math.max(12,indexOfTarget+1));
  }
  async function load(){
    if(records||pending||!year||!panel.open)return;
    const version=generation;
    pending=true;
    message.textContent='正在讀取 '+year+' 年史料…';
    try{
      const rows=await source.year(year);
      if(version!==generation)return;
      records=rows;
      for(const r of records)r.search=normal([r.rid,r.id,r.book,r.sec,r.era,r.ctx,r.md,r.raw,r.tags,r.quote,r.whole,r.flag,r.compare,r.why].join(' '));
      const target=records.find(r=>r.rid===requested);
      if(target)mode=target.group==='事件推年'?'events':'single';
      render(target?.rid);requested=null;
    }catch(error){
      if(version!==generation)return;
      message.replaceChildren('本年史料未能載入。',btn('重新載入',load));
    }finally{
      if(version===generation)pending=false;
    }
  }
  query.oninput=()=>render();book.onchange=topic.onchange=()=>render();
  panel.addEventListener('toggle',load);
  function show(next){
    if(next===year)return;
    generation++;year=next;records=null;pending=false;
    list.replaceChildren();message.textContent='';
    panel.hidden=!year;
    if(!year)return;
    const [direct=0,inferred=0,risk=0]=index.counts[year]||[];
    counts.textContent=year+' 年 · 單年 '+direct+' · 推年 '+inferred+(risk?' · 優先校讀 '+risk:'');
    single.textContent='單年材料 '+direct;events.textContent='事件推年 '+inferred;
    ranges.href='five-histories.html?year='+year+'&view=ranges';
    mode=!direct&&inferred?'events':'single';
    clearFilters();selectedModes();
    if(opening&&(!initialYear||initialYear===year)){
      panel.open=true;opening=false;
      if(!requested)requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
    }else requested=null;
    load();
  }
  window.FiveHistories={show};
})();
