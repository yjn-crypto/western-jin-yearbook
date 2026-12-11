/* Shared by the annual tables and the five-book concordance. */
(() => {
  'use strict';
  const index = window.FIVE_HISTORY_INDEX;
  const cache = new Map();
  const dates = [[220,279,'三國',''],[266,316,'西晉','western-jin'],
    [317,420,'東晉','eastern-jin'],[420,479,'劉宋','liu-song'],[479,502,'南齊','southern-qi'],
    [502,557,'蕭梁','southern-liang'],[557,588,'南陳','chen']];
  const targets = (year, rid) => dates.filter(([lo,hi])=>year>=lo && year<=hi).map(([, ,name,dynasty])=>{
    const args = new URLSearchParams({year,sources:1});
    if(dynasty)args.set('dynasty',dynasty);
    if(rid)args.set('record',rid);
    return {url:(dynasty?'index.html?':'three-kingdoms.html?')+args+'#fiveHistories',label:name+'年表'};
  });
  async function read(block) {
    const result=await fetch('data/five-histories/'+block.file+'?v=20261212d');
    if (!result.ok) throw new Error('未能讀取五史資料');
    const bytes=new Uint8Array(await result.arrayBuffer());
    const data=bytes[0]===31 && bytes[1]===139
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
      : JSON.parse(new TextDecoder().decode(bytes));
    if(data.length!==block.count)throw new Error('五史資料未載入完整');
    return data;
  }
  function load(block){
    if(!cache.has(block.file))cache.set(block.file,read(block).catch(err=>{cache.delete(block.file);throw err;}));
    return cache.get(block.file);
  }
  const record = row => Object.fromEntries(index.keys.map((key,i)=>[key,row[i]]));
  async function year(y) {
    const b=index.blocks.find(b=>b.first<=y&&y<=b.last);
    if(!b)return [];
    // Some bounds collapse to the same year. Preserve their classification.
    return (await load(b)).map(record).filter(r=>r.y===y && r.z===y &&
      (r.group==='单年材料'||r.group==='事件推年'));
  }
  async function all(){
    return {...index,rows:(await Promise.all(index.blocks.map(load))).flat()};
  }
  window.FiveHistoryData={year,all,targets};
})();
