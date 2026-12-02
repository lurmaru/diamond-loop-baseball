/* A compact, deterministic expedition. Only confirmed actions advance time. */
(function(){
  'use strict';
  const roles=['剣士','魔道士','斥候','盾騎士','薬師','狩人','傭兵','星詠み','吟遊詩人'];
  const arts=['連撃','星火','看破','かばう','手当て','貫通矢','反撃','星読み','勇気の歌'];
  const effects=['追撃で敵を削る','火で強敵を削る','奇襲を見破る','味方の負傷を防ぐ','味方の負傷を防ぐ','矢で敵を削る','反撃で敵を削る','危険を予知する','歌で仲間を強化'];
  const names='ユナ ミラ オズ ネル エルン トルカ ルカ テオ フェイ ナギ イリス ルネ シオン エダ アトリ リュカ ロイ カイ ベル ニル'.split(' ');
  const stages=['入門','基礎','見習','習熟','一人前','熟練','練達','名手','達人','皆伝'];
  const thresholds=[18,35,55,86,125,172,230,300,385,480];
  const moves={train:'野営で稽古',fight:'魔物討伐',loot:'宝箱を探す',rest:'泉で休息',scout:'足跡を追う',boss:'層の主に挑む',study:'先達の修練札'};
  const rand=s=>((s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0)/4294967296);
  const die=(s,n)=>Math.floor(rand(s)*n);
  const person=(s,id)=>s.roster.find(p=>p.id===id);
  const level=(p,k)=>thresholds.filter(t=>(p.skills[k]||0)>=t).length;
  const age=(s,p)=>p.age+Math.floor((s.month-p.joined)/12);
  const cost=s=>18+s.hall*12;
  const grades=['C','B','A','S','SS','Z'];
  const grade=p=>p.grade??[0,2,4][p.talent];
  const maxPower=(s,p)=>28+5*s.hall+[0,2,5,7,10,15][grade(p)];
  const weaponNames=['鉄の旅剣','銀紋の剣','星冠の宝剣'];
  const itemPower=item=>typeof item==='number'?item:item.power;
  const itemTier=item=>typeof item==='number'?null:item.tier;
  function bestWeapon(s){return s.armory.reduce((best,item)=>itemPower(item)>itemPower(best)?item:best,0);}
  function odds(s){
    const genius=Math.min(.12,.018+s.hall*.005),gifted=Math.min(.8,.2+s.hall*.008);
    return [(1-gifted)*.64,(1-gifted)*.36,(gifted-genius)*.80,(gifted-genius)*.20,genius*.88,genius*.12];
  }
  function log(s,msg){s.news.unshift(msg);s.news.length=Math.min(30,s.news.length);}
  function hire(s,role){
    const available=names.filter(n=>!s.roster.some(p=>p.name===n));
    const name=available[die(s,available.length)]||'旅人'+s.next;
    let roll=rand(s),grade=5;const rates=odds(s);
    while(grade>0&&roll>=rates[grade]){roll-=rates[grade];grade--;}
    const talent=grade>=4?2:grade>=2?1:0;
    const p={id:s.next++,name,role,talent,power:8+talent*2+die(s,4),xp:0,skills:{},age:18+die(s,12),joined:s.month,
      weapon:0,hurt:0,retiring:false,loyalty:rand(s),student:null};
    p.grade=grade;s.roster.push(p);return p;
  }
  function initial(seed){
    const s={v:1,rng:seed>>>0,next:1,month:0,gold:12,hall:0,depth:1,record:0,hand:3,roster:[],party:[],dispatch:[],mission:null,
      scrolls:[],armory:[],retired:[],news:[],trip:null,last:'',week:0};
    for(const role of [3,0,1,2])hire(s,role);
    s.roster[0].age=42;
    s.party=s.roster.slice(0,3).map(p=>p.id);return s;
  }
  function improve(s,p,k,points,feat=false,ceiling=10){
    const before=level(p,k);
    if(k!==p.role&&!before&&level(p,p.role)<6)return;
    if(before>=ceiling)return;
    let value=Math.min(thresholds[ceiling-1],(p.skills[k]||0)+points);
    if(before<10&&!feat)value=Math.min(value,479);
    p.skills[k]=value;
    const after=level(p,k);
    if(after>before){
      const msg=p.name+'「'+arts[k]+'」'+(after===10?'皆伝！':'Lv.'+after+' '+stages[after-1]);
      log(s,msg);if(s.trip)s.trip.events.push(msg);
      if(after===10)s.finds?.push({kind:'master',role:p.role,name:p.name,skill:k});
      if(after===10&&!s.scrolls.includes(k))s.scrolls.push(k);
    }
  }
  function experience(s,p,n){
    p.xp+=n*(1+.12*Math.sqrt(s.hall));const add=Math.floor(p.xp/14);
    p.power=Math.min(maxPower(s,p),p.power+add);p.xp%=14;
  }
  function pick(s,id,group){
    const p=person(s,id);if(s.trip||!p||s.mission?.ids.includes(id))return false;
    const list=group==='party'?s.party:s.dispatch,other=group==='party'?s.dispatch:s.party;
    if(list.includes(id)){list.splice(list.indexOf(id),1);return true;}
    if(p.hurt>=2)return false;
    if(list.length>=(group==='party'?3:2))return false;
    if(other.includes(id))other.splice(other.indexOf(id),1);list.push(id);return true;
  }
  function send(s){
    if(s.trip||s.mission||!s.dispatch.length||s.dispatch.some(id=>!person(s,id)||person(s,id).hurt>=2||person(s,id).retiring))return false;
    s.mission={ids:s.dispatch.slice(),left:3};s.dispatch=[];return true;
  }
  function tick(s){
    s.week++;const t=s.trip,away=s.mission?.ids||[];
    const home=s.roster.filter(p=>!t.ids.includes(p.id)&&!away.includes(p.id));
    const teachers=home.filter(p=>p.hurt===0&&Object.keys(p.skills).some(k=>level(p,k)===10));
    for(const p of home){
      if(p.hurt){p.hurt--;t.home.addRecovery=true;continue;}
      experience(s,p,1);if(level(p,p.role))improve(s,p,p.role,1,false,6);
      const mentor=teachers.find(m=>m!==p&&m.student===p.id)||teachers.find(m=>m!==p&&!m.student);
      if(mentor){
        const k=Object.keys(mentor.skills).map(Number).find(k=>level(mentor,k)===10&&level(p,k)<6&&(k===p.role||level(p,p.role)>=6));
        if(k!==undefined)improve(s,p,k,3,false,6);
      }
    }
    if(s.mission&&!--s.mission.left){
      const pay=5+die(s,6);s.gold+=pay;
      for(const id of away){const p=person(s,id);experience(s,p,8);improve(s,p,p.role,5,false,8);if(rand(s)<.15)p.hurt=Math.min(2,p.hurt+1);}
      s.mission=null;t.events.push('派遣隊が帰還。金貨 +'+pay);log(s,t.events.at(-1));
    }
  }
  function draw(s){
    const t=s.trip;const pool=['train','fight','loot','rest','scout','fight','train'];
    if(s.scrolls.length)pool.push('study');
    const cards=[];while(pool.length&&cards.length<s.hand){const m=pool.splice(die(s,pool.length),1)[0];if(!cards.includes(m))cards.push(m);}
    if(t.steps>=2&&!t.cleared)cards[cards.length-1]='boss';
    t.cards=cards;
  }
  function start(s){
    if(s.trip||!s.party.length||s.party.some(id=>!person(s,id)||person(s,id).hurt>=2||s.mission?.ids.includes(id)))return false;
    s.trip={ids:s.party.slice(),cards:[],steps:0,depth:s.depth,gold:0,gear:[],events:[],home:{},last:'',cleared:false};draw(s);return true;
  }
  function retire(s,p,dead){
    if(!dead&&p.weapon)s.armory.push(p.weaponTier==null?p.weapon:{power:p.weapon,tier:p.weaponTier});
    s.retired.unshift({name:p.name,age:age(s,p),dead});s.retired.length=Math.min(60,s.retired.length);
    s.roster=s.roster.filter(v=>v!==p);s.party=s.party.filter(id=>id!==p.id);s.dispatch=s.dispatch.filter(id=>id!==p.id);
    for(const v of s.roster)if(v.student===p.id)v.student=null;
    log(s,p.name+(dead?'は冒険の途上で亡くなった。':'が引退。武器をギルドに託した。'));
  }
  function back(s){
    const t=s.trip;if(!t||!t.steps)return false;
    const lastMonth=s.month;
    s.gold+=t.gold;s.armory.push(...t.gear);s.month=Math.floor(s.week/4);
    for(const id of t.ids){const p=person(s,id);if(p?.retiring)retire(s,p,false);}
    for(const p of s.roster){
      const birthday=Math.floor((s.month-p.joined)/12)>Math.floor((lastMonth-p.joined)/12);
      if(!p.retiring&&birthday&&age(s,p)>=40&&rand(s)<Math.min(.55,.08+(age(s,p)-40)*.008)*(1-p.loyalty)){
        p.retiring=true;log(s,p.name+'が引退を希望。最後の遠征を選べます。');
      }
    }
    s.last='帰還　金貨 +'+t.gold+(t.gear.length?' ／ 武器 +'+t.gear.length:'')+(t.home.addRecovery?' ／ 留守組が療養':'')+'。 '+t.events.slice(-4).join(' ／ ');
    log(s,s.last);s.trip=null;return true;
  }
  function act(s,i){
    const t=s.trip,m=t?.cards[i];if(!m)return false;
    const team=t.ids.map(id=>person(s,id)).filter(Boolean),combat=m==='boss'||m==='fight';
    s.finds=[];t.steps++;tick(s);
    const threat=15+t.depth*4+(m==='boss'?15:0);
    let won=false,msg='';
    if(combat){
      const strength=(t.clue?6:0)+team.reduce((a,p)=>a+Math.max(1,p.power+p.weapon+Object.keys(p.skills).reduce((v,k)=>v+level(p,k),0)-p.hurt*4),0);
      t.clue=false;
      won=strength+die(s,18)>=threat;
      if(won){t.gold+=m==='boss'?12:4;msg='討伐成功。';if(m==='boss'){t.cleared=true;s.record=Math.max(s.record,t.depth);}}
      else msg='押し戻された。';
      const scout=team.find(p=>[2,7].some(k=>level(p,k)>0&&rand(s)<.035*level(p,k)));
      if(scout)msg+=scout.name+'が危険を見抜いた。';
      if(!scout&&(!won||rand(s)<.14)){
        const target=team[die(s,team.length)],shield=team.find(p=>p!==target&&[3,4].some(k=>level(p,k)>0&&rand(s)<.16+.055*level(p,k)));
        if(shield){msg+=shield.name+'が負傷を防いだ。';}
        else if(target.hurt>=2){msg+=target.name+'が死亡。';retire(s,target,true);}
        else{target.hurt++;msg+=target.name+(target.hurt===2?'が重傷。':'が軽傷。');}
      }
    }else if(m==='loot'){
      const q=rand(s);const weapon=1+Math.floor(t.depth/2)+(q<.04?5:q<.25?2:0);
      const tier=q<.04?2:q<.25?1:0;
      t.gear.push({power:weapon,tier});t.gold+=2;msg=weaponNames[tier]+'を発見。威力 +'+weapon;
      s.finds.push({kind:'weapon',tier,power:weapon});
    }else if(m==='scout'){t.clue=true;t.gold+=1;msg='足取りを読んだ。次の戦闘の戦力 +6。';}
    else if(m==='rest'){for(const p of team)if(p.hurt===1)p.hurt=0;msg='泉で軽傷が癒えた。';}
    else msg=m==='study'?'先達の技を稽古した。':'野営で腕を磨いた。';
    for(const p of team){
      if(!person(s,p.id))continue;
      experience(s,p,m==='train'?6:combat?5:2);
      const practice=m==='train'?2+die(s,4):combat?2+die(s,5):m==='scout'&&[2,7].includes(p.role)?4:1;
      improve(s,p,p.role,practice,m==='boss'&&won&&threat>=p.power);
      if(m==='study')improve(s,p,sampleScroll(s,p),4,false,8);
      if(combat){
        const other=Object.keys(p.skills).map(Number).find(k=>k!==p.role&&level(p,k)>0&&level(p,k)<10);
        if(other!==undefined)improve(s,p,other,2,m==='boss'&&won&&threat>=p.power);
      }
    }
    t.last=msg;
    if(combat)t.events.push(msg);
    if(!team.some(p=>person(s,p.id))){t.gold=0;t.gear=[];t.events.push('全滅。遠征の戦利品を失った。');back(s);}
    else if(t.steps>=6||t.cleared){back(s);}
    else draw(s);return true;
  }
  function sampleScroll(s,p){return s.scrolls.find(k=>k!==p.role&&level(p,k)<8)??p.role;}
  function manage(s,cmd,n){
    if(s.trip)return false;const p=person(s,n);
    if(cmd==='hire'&&s.gold>=10&&s.roster.length<12){s.gold-=10;const v=hire(s,die(s,9));s.last=(v.talent===2?'天才が加入！ ':'契約成立。')+v.name+' ・ '+roles[v.role];}
    else if(cmd==='hall'&&s.gold>=cost(s)){s.gold-=cost(s);s.hall++;s.last='訓練場 Lv.'+s.hall+'。経験と育成上限が上昇。';}
    else if(cmd==='hand'&&s.hand<5&&s.gold>=30*s.hand){s.gold-=30*s.hand;s.hand++;s.last='手札を永久拡張。';}
    else if(cmd==='gear'&&p&&!s.mission?.ids.includes(n)&&itemPower(bestWeapon(s))>p.weapon){
      const best=bestWeapon(s);s.armory.splice(s.armory.indexOf(best),1);
      if(p.weapon)s.armory.push(p.weaponTier==null?p.weapon:{power:p.weapon,tier:p.weaponTier});
      p.weapon=itemPower(best);p.weaponTier=itemTier(best);s.last=p.name+'に威力 +'+p.weapon+'の武器を装備。';
    }
    else if(cmd==='retire'&&p?.retiring&&!s.mission?.ids.includes(n)){retire(s,p,false);s.last=p.name+'を見送った。';}
    else if(cmd==='depth'&&n>=1&&n<=s.record+1)s.depth=n;
    else if(cmd==='aid'&&!s.roster.some(v=>v.hurt<2&&!s.mission?.ids.includes(v.id))){for(const v of s.roster)v.hurt=0;if(!s.roster.filter(v=>!s.mission?.ids.includes(v.id)).length)hire(s,3);s.last='救護所の援助を受け、再出発できる。';}
    else return false;
    return true;
  }
  const api={initial,roles,arts,effects,stages,thresholds,moves,person,level,age,cost,pick,send,start,act,back,manage,
    grades,grade,maxPower,weaponNames,itemPower,bestWeapon,odds};
  if(typeof module==='object')module.exports=api;else globalThis.Trail=api;
})();
