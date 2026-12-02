const G=require('../trail-engine.js');
const assert=require('node:assert/strict');
function run(seed,count){
  const s=G.initial(seed),results={};let first=0,master=0;
  for(let i=1;i<=count;i++){
    G.manage(s,'aid',0);
    const ready=s.roster.filter(p=>p.hurt<2).sort((a,b)=>b.power-a.power);
    s.party=ready.slice(0,3).map(p=>p.id);
    if(s.gold>=G.cost(s))G.manage(s,'hall',0);
    if(ready.length<3&&s.gold>=10){G.manage(s,'hire',0);s.party=s.roster.filter(p=>p.hurt<2).slice(0,3).map(p=>p.id);}
    assert.ok(G.start(s));
    while(s.trip){
      const t=s.trip;
      if(t.steps&&t.ids.some(id=>G.person(s,id)?.hurt===2)){assert.ok(G.back(s));break;}
      const prefs=['boss','fight','train','loot','scout','rest','study'];
      const at=t.cards.indexOf(prefs.find(m=>t.cards.includes(m)));
      assert.ok(G.act(s,at));
    }
    if(!first&&s.roster.some(p=>G.level(p,p.role)))first=i;
    if(!master&&s.scrolls.length)master=i;
    if(s.record>=s.depth&&s.roster.some(p=>p.power>32+s.depth*3))G.manage(s,'depth',s.depth+1);
    if([1,3,10,50,count].includes(i)){
      results[i]={skills:s.roster.reduce((sum,p)=>sum+Object.keys(p.skills).filter(k=>G.level(p,k)>0).length,0),
        max:Math.max(0,...s.roster.map(p=>G.level(p,p.role))),masters:s.scrolls.length};
    }
  }
  return {first,master,results};
}
if(require.main===module){
  const count=Number(process.argv[2]||1000),trips=100,totals={},first=[],master=[];
  for(let i=1;i<=count;i++){
    const r=run(i*971,trips);if(r.first)first.push(r.first);if(r.master)master.push(r.master);
    for(const [n,obj] of Object.entries(r.results)){
      totals[n]??={};for(const [k,v] of Object.entries(obj))totals[n][k]=(totals[n][k]||0)+v/count;
    }
  }
  console.log(JSON.stringify({count,trips,totals,firstMedian:first.sort((a,b)=>a-b)[Math.floor(first.length/2)],masterCount:master.length,masterMedian:master.sort((a,b)=>a-b)[Math.floor(master.length/2)]}));
}
module.exports={run};
