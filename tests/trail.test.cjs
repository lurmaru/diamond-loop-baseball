const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../trail-engine');
function play(s,move){s.trip.cards=[move];assert.ok(G.act(s,0));}
test('nine training ranks, boss-gated mastery and permanent teaching',()=>{
  const s=G.initial(913),p=s.roster[0],k=p.role;
  for(const [i,x] of G.thresholds.entries()){p.skills[k]=x;assert.equal(G.level(p,k),i+1);}
  p.skills[k]=477;G.start(s);play(s,'train');assert.equal(G.level(p,k),9);
  assert.equal(s.scrolls.length,0);p.weapon=100;play(s,'boss');assert.deepEqual(s.scrolls,[k]);
  G.pick(s,p.id,'party');const pupil=s.roster[3];p.student=pupil.id;pupil.role=k;pupil.skills[k]=17;
  G.start(s);play(s,'rest');assert.equal(G.level(pupil,k),1);
  G.back(s);p.retiring=true;G.manage(s,'retire',p.id);assert.deepEqual(s.scrolls,[k]);
});
test('party members, dispatched duo and resting members are mutually exclusive',()=>{
  const s=G.initial(98);G.manage(s,'hire');const a=s.roster[3],b=s.roster[4];
  G.pick(s,a.id,'dispatch');G.pick(s,b.id,'dispatch');assert.ok(G.send(s));assert.equal(G.pick(s,a.id,'party'),false);
  G.start(s);play(s,'rest');const t=JSON.parse(JSON.stringify(s));play(t,'rest');play(t,'rest');
  assert.equal(t.mission,null);assert.equal(G.person(t,a.id).xp,8);assert.equal(G.person(t,b.id).xp,8);
  assert.ok(t.trip.events.some(e=>e.includes('派遣隊')));const gold=t.gold;play(t,'rest');assert.equal(t.gold,gold);
});
test('practice and teaching cannot bypass practical mastery or flood a novice with secondary skills',()=>{
  const s=G.initial(83),p=s.roster[0];s.scrolls=[2];G.start(s);
  for(let i=0;i<4;i++)play(s,'study');assert.equal(p.skills[2],undefined);
  p.skills[p.role]=172;play(s,'study');assert.ok(p.skills[2]>0);assert.equal(G.level(p,2),0);
});
test('a wounded solo adventurer can retreat safely or die, and a wiped guild can recover',()=>{
  const s=G.initial(73);s.roster=s.roster.slice(0,1);s.party=[s.roster[0].id];G.start(s);play(s,'loot');
  s.roster[0].hurt=2;s.trip.depth=100;
  const safe=JSON.parse(JSON.stringify(s));G.back(safe);assert.equal(safe.roster.length,1);assert.ok(safe.armory.length);
  play(s,'boss');assert.equal(s.roster.length,0);assert.equal(s.armory.length,0);assert.ok(s.retired[0].dead);
  assert.ok(G.manage(s,'aid'));G.pick(s,s.roster[0].id,'party');assert.ok(G.start(s));
});
test('a healthy reserve heals or studies while the entire field party earns experience',()=>{
  const s=G.initial(33);s.roster[3].hurt=2;G.start(s);play(s,'train');
  assert.equal(s.roster[3].hurt,1);for(const id of s.party)assert.ok(G.person(s,id).xp>0);
  play(s,'rest');assert.equal(s.roster[3].hurt,0);play(s,'rest');assert.ok(s.roster[3].xp>0);
});
