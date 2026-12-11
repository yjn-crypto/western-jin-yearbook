// Run with node scripts/check-three-kingdoms.cjs. Uses only the published data.
const assert = require('node:assert/strict');
global.window = global;
require('../data/three-kingdoms.js');
require('../data/three-kingdoms-periods.js');
require('../three-kingdoms-model.js');
const {annual,reference,compare,filter,rows} = THREE_KINGDOMS_MODEL;
const count = items => [items.length, items.reduce((n,r)=>n+r.children.length,0)];
const scope = {曹魏:[220,265],蜀漢:[221,263],孫吳:[220,279],公孫氏:[220,237]};
for (const r of rows) {
  const [a,b] = scope[r.power];
  assert(r.start>=a && r.end<=b && r.start<=r.end && r.source.includes('第二版上冊第 '));
  for (const c of r.children) assert(c.name && c.start<=c.end);
}
let records=0, counties=0;
for (let y=220;y<=279;y++) {
  const data=annual(y);
  const [nr,nc]=count(data);
  records+=nr;
  counties+=nc;
  for (const [power,[a,b]] of Object.entries(scope))
    assert.equal(data.some(r=>r.power===power),y>=a && y<=b);
  const seats=new Map(), present=new Set();
  for (const r of data) {
    const key=[r.power,r.state,r.name].join('/');
    assert(!present.has(key),y+' '+key);
    present.add(key);
    const area=[r.power,r.state].join('/');
    if (seats.has(area)) assert.equal(seats.get(area),r.seat);
    seats.set(area,r.seat);
    assert.equal(r.children.length,new Set(r.children.map(c=>c.name)).size);
  }
}
for (const [year,old,current] of [[221,[131,1125],[131,1125]],[239,[142,1158],[142,1156]],[262,[148,1181],[148,1180]]]) {
  assert.deepEqual(count(reference(year)),old);
  assert.deepEqual(count(annual(year)),current);
  console.log(year,compare(annual(year),reference(year)).map(d=>d.row.name).join('、'));
}
const has=(year,power,name,county)=>annual(year).some(r=>r.power===power&&r.name===name&&(!county||r.children.some(c=>c.name===county)));
assert(has(237,'公孫氏','遼東郡') && has(238,'曹魏','遼東郡'));
assert(has(241,'曹魏','河南尹','滎陽') && has(242,'曹魏','滎陽郡','滎陽'));
assert(!has(242,'曹魏','河南尹','滎陽'));
assert(has(239,'蜀漢','犍為郡','南廣') && !has(239,'蜀漢','朱提郡','南廣'));
assert(!has(249,'蜀漢','涪陵郡','漢平') && has(250,'蜀漢','涪陵郡','漢平'));
assert(has(263,'蜀漢','蜀郡','成都') && has(264,'曹魏','蜀郡','成都'));
assert(has(266,'孫吳','吳興郡'));
assert.equal(filter(annual(242),{q:'荥阳'})[0].children.length,9);
assert.equal(filter(reference(262),{q:'交趾郡'}).length,1);
console.log('220—279',rows.length,records,counties);
