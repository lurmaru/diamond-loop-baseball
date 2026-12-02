(function(){
  'use strict';
  const G=Trail,root=document.querySelector('#game'),key='starfall.free-expedition.v1';
  let s,warning='',allowSave=true;
  try{const raw=localStorage.getItem(key);s=raw?JSON.parse(raw):null;if(s&&(s.v!==1||!Array.isArray(s.roster)))throw Error();}
  catch{allowSave=false;warning='保存記録を読み込めません。一時プレイ中です。';s=null;}
  if(!s){
    s=G.initial(crypto.getRandomValues(new Uint32Array(1))[0]);
    beginShow('結成の契約書',s.roster.map(contract));
  }
  let sound=false,audio;
  try{sound=localStorage.getItem('starfall.trail.sound')==='on';}catch{}
  function ring(rare){
    if(!sound)return;
    try{
      audio??=new AudioContext();
      audio.resume().catch(()=>{});
      (rare?[392,523,659,784,1046]:[440,554,659]).forEach((hz,i)=>{
        const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+.065*i;
        o.frequency.value=hz;g.gain.setValueAtTime(.035,at);g.gain.exponentialRampToValueAtTime(.0001,at+.24);
        o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+.25);
      });
    }catch{}
  }
  function contract(p){return {kind:'recruit',grade:G.grade(p),role:p.role,name:p.name,power:p.power,cap:G.maxPower(s,p)};}
  function beginShow(title,items){s.show={title,items,opened:0};}
  function save(){try{if(allowSave)localStorage.setItem(key,JSON.stringify(s));else throw Error();}catch{document.querySelector('#save').textContent='一時プレイ';}}
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(a,n,label,style='secondary',off=false)=>`<button data-a="${a}" data-n="${n}" class="${style}" ${off?'disabled':''}>${label}</button>`;
  const pic=p=>`<img class="portrait" src="./assets/guild/role-${p.role}.webp" alt="${G.roles[p.role]}">`;
  const cond=p=>['元気','軽傷','重傷'][p.hurt];
  const rarity=g=>'<span class="grade-tag g'+g+'">'+G.grades[g]+'</span>';
  const weaponRanks=['N','R','SR'];
  const motes='<span class="motes" aria-hidden="true">✦　✧　✦</span>';
  function presentation(item){
    if(item.kind==='recruit')return {g:item.grade,rank:G.grades[item.grade],title:item.name,sub:G.roles[item.role]+(item.grade>=4?' ・ 天才':item.grade>=2?' ・ 秀才':''),
      image:'<img src="./assets/guild/role-'+item.role+'.webp" alt="">',detail:G.arts[item.role]+'の素養 ／ 力量 '+item.power+' ／ 育成上限 '+item.cap};
    if(item.kind==='master')return {g:5,rank:'皆伝',title:G.arts[item.skill],sub:item.name+'が極めた技',
      image:'<img src="./assets/guild/role-'+item.role+'.webp" alt="">',detail:'熟練 Lv.10。後輩に教えられるようになった。'};
    return {g:[0,2,4][item.tier],rank:weaponRanks[item.tier],title:G.weaponNames[item.tier],sub:'宝箱の鑑定',
      image:'<img src="./assets/guild/weapon-'+item.tier+'.webp" alt="">',
      detail:'武器の威力 +'+item.power+' ／ '+(s.trip?'帰還すると装備できます':'ギルドに持ち帰った武器')};
  }
  function revealBoard(){
    const q=s.show,front=q.opened>0,item=q.items[front?(q.focus??q.opened-1):0],p=presentation(item);
    const next=q.items[q.opened],nextGrade=next?presentation(next).g:0;
    const hint=nextGrade===5?'封から虹色の光がこぼれている。':nextGrade>=3?'金色の光が封の隙間に揺れる。':nextGrade===2?'封印が銀色にきらめく。':'星の封印に触れて開こう。';
    const cover=item.kind==='weapon'?'未鑑定の宝箱':item.kind==='master'?'奥義の証':'未開封の契約書';
    const emblem=item.kind==='weapon'?'<svg class="chest" viewBox="0 0 100 80" aria-hidden="true"><path d="M10 40v-7q0-20 17-20h46q17 0 17 20v7zM10 43h80v25H10z" fill="#945d38" stroke="#eed299" stroke-width="3"/><path d="M25 14v53m49-53v53" stroke="#d7b369" stroke-width="6"/><rect x="44" y="34" width="13" height="18" rx="2" fill="#ffe4a0"/></svg>':'<div class="seal"><img src="./assets/guild/star.svg" alt=""></div>';
    const card=front?`<div class="draw-face g${p.g}"><div class="art-window">${p.image}<b>${esc(p.rank)}</b></div><small>${esc(p.sub)}</small><strong>${esc(p.title)}</strong>${p.g>=3?motes:''}</div>`:
      `<div class="draw-back g${nextGrade}">${emblem}<strong>${cover}</strong>${nextGrade>=3?motes:''}</div>`;
    const action=next?'open':'dismiss';
    return `<section class="opening-stage sheet"><div class="heading"><h2>${esc(q.title)}</h2><span>${q.opened} / ${q.items.length}</span></div>
      <div class="draw-layout"><button class="card-touch" data-a="${action}" aria-label="${next?'封を開く':'冒険に戻る'}">${card}</button>
      <div class="draw-caption" aria-live="polite"><h3>${front?esc(p.title):cover}</h3><p>${front?esc(p.detail):esc(hint)}</p>
      ${next&&front?'<p class="next-hint">次の一枚 ・ '+hint+'</p>':''}
      <div class="actions">${btn(action,0,next?(front?'次の封を開く':'封を開く'):'冒険に戻る','primary')}
      ${q.items.length-q.opened>1?btn('all',0,'まとめて開封','pill'):''}</div></div></div>
      ${q.items.length>1?'<div class="draw-register">'+q.items.map((v,i)=>{const entry=presentation(v);return i<q.opened?btn('inspect',i,'<b>'+esc(entry.rank)+'</b> '+esc(entry.title),'pill'):'<span>◇ 未開封</span>';}).join('')+'</div>':''}</section>`;
  }
  const who=id=>G.person(s,id);
  function tokens(ids){return '<div class="partyrow">'+ids.map(who).filter(Boolean).map(p=>`<div class="token g${G.grade(p)}"><div class="token-art">${pic(p)}${rarity(G.grade(p))}</div><b>${esc(p.name)}</b><small>${G.roles[p.role]} ・ ${cond(p)}</small><small>${G.arts[p.role]} ${G.level(p,p.role)?'Lv.'+G.level(p,p.role):'修行中'}</small></div>`).join('')+'</div>';}
  function member(p){
    const away=s.mission?.ids.includes(p.id),on=s.party.includes(p.id),second=s.dispatch.includes(p.id);
    const skills=[...new Set([p.role,...Object.keys(p.skills).map(Number)])].map(k=>{
      const lv=G.level(p,k),xp=p.skills[k]||0;
      return `<div class="artlevel">${G.arts[k]}　${lv?'Lv.'+lv+' '+G.stages[lv-1]:'未習得'} ／ 10</div>
        <progress class="track" aria-label="次の段階まで" value="${lv===10?1:xp-(G.thresholds[lv-1]||0)}" max="${lv===10?1:G.thresholds[lv]-(G.thresholds[lv-1]||0)}"></progress>
        <small>${lv===10?'後輩に直接指導できる':lv===9?'皆伝条件 ・ 熟練480と、自分の力量以上の主に勝利':G.effects[k]+' ・ 次まで '+(G.thresholds[lv]-xp)}</small>`;
    }).join('');
    const master=Object.keys(p.skills).some(k=>G.level(p,k)===10);
    const mentor=master?`<label>弟子 <select data-teacher="${p.id}"><option value="0">おまかせ</option>${s.roster.filter(v=>v!==p).map(v=>`<option value="${v.id}" ${p.student===v.id?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label>`:'';
    return `<article class="member g${G.grade(p)}">${pic(p)}<div class="bio">${rarity(G.grade(p))} <b>${esc(p.name)}　${G.roles[p.role]}</b>
      <p>${G.age(s,p)}歳 ／ ${cond(p)} ／ ${['標準','秀才','天才'][p.talent]} ／ 力量 ${p.power}（上限 ${G.maxPower(s,p)}） ／ ${p.weaponTier==null?'武器':weaponRanks[p.weaponTier]+' '+G.weaponNames[p.weaponTier]} +${p.weapon}</p>
      ${skills}<div class="actions">${btn('party',p.id,on?'✓ 出撃隊':'出撃へ','pill',away||(!on&&(p.hurt===2||s.party.length>=3)))}
      ${btn('dispatch',p.id,away?'派遣中':second?'✓ 派遣候補':'派遣へ','pill',away||p.retiring||(!second&&(p.hurt===2||s.dispatch.length>=2)))}
      ${G.itemPower(G.bestWeapon(s))>p.weapon?btn('gear',p.id,'強い武器を装備','pill',away):''}</div>${mentor}
      ${p.retiring?'<p>引退を希望。最後に出撃するか、ここで見送れます。</p>'+btn('retire',p.id,'引退を見送る','pill'):''}</div></article>`;
  }
  function base(){
    const stock=weaponCollection();
    return `<div class="sheet"><div class="heading"><h2>遠征の支度</h2><span>第${s.depth}層</span></div>
      <p class="hint">1〜3人で出発。行動札を選んで仲間を育て、戦利品を持ち帰ろう。</p>${tokens(s.party)}
      <div class="actions">${btn('start',0,'森に出発','primary',!s.party.length||s.party.some(id=>who(id).hurt===2))}
      ${s.roster.length?btn('album',0,'契約名鑑を見る','pill'):''}
      ${s.record?btn('depth',Math.max(1,s.depth-1),'浅い層へ','pill',s.depth===1)+btn('depth',s.depth+1,'深い層へ','pill',s.depth>s.record):''}</div>
      ${!s.roster.some(v=>v.hurt<2&&!s.mission?.ids.includes(v.id))?btn('aid',0,'救護所の援助を受ける','primary'):''}
      <p class="last" role="status">${esc(s.last||'最初の目標は、新人の得意技を1つ習得すること。')}</p></div>
      <details class="sheet" id="roster" ${rosterOpen?'open':''}><summary>出撃・派遣の編成　${s.roster.length}人</summary>
      <p class="hint">出撃枠を外すと別の仲間を選べます。留守組は自動で自主稽古か療養。皆伝者は弟子を指導します。</p>
      ${s.roster.map(member).join('')}<div class="actions">${btn('send',0,'派遣依頼に送る','primary',!s.dispatch.length||!!s.mission)}</div>
      <p>${s.mission?'派遣隊の帰還まで '+s.mission.left+'手':'派遣は1〜2人。遠征が3手進むと金貨と経験を持ち帰ります。'}</p></details>
      ${stock.length?'<details class="sheet"><summary>武器の名鑑</summary><div class="armory">'+stock.map(w=>btn('viewWeapon',w.tier,'<img src="./assets/guild/weapon-'+w.tier+'.webp" alt="">'+weaponRanks[w.tier]+' '+G.weaponNames[w.tier]+'<small>最高威力 +'+w.power+'</small>','pill')).join('')+'</div></details>':''}`;
  }
  function weaponCollection(){
    const gear=[...s.armory,...s.roster.map(p=>({tier:p.weaponTier,power:p.weapon}))];
    return weaponRanks.map((_,tier)=>{
      const power=gear.reduce((best,w)=>w.tier===tier?Math.max(best,w.power):best,0);
      return power?{kind:'weapon',tier,power}:null;
    }).filter(Boolean);
  }
  function field(){
    const t=s.trip,team=t.ids.map(who).filter(Boolean),risk=team.filter(p=>p.hurt===2);
    const illustrations={train:'role-0',fight:'foe-0',loot:'weapon-1',rest:'valley',scout:'role-2',boss:'foe-2',study:'role-7'};
    const hints={train:'安全に経験と得意技の熟練を獲得',fight:'全員が実戦経験。負傷の可能性あり',loot:'武器を1本鑑定。まれに希少武器',rest:'全員の軽傷を回復',scout:'次の戦闘の戦力 +6。斥候・星詠みは熟練も獲得',boss:'突破で次の層を開放。敗北・負傷の危険',study:'ギルドに残った技を稽古'};
    return `<div class="sheet"><div class="heading"><h2>森の第${t.depth}層</h2><span>${t.steps} / 6 手</span></div>${tokens(t.ids)}
      <p class="last" role="status">${esc(t.last||'森の入口に着いた。最初の行動を選ぼう。')}</p>
      ${risk.length?'<p class="danger">'+risk.map(v=>esc(v.name)).join('・')+'は重傷。次の戦闘で死亡する危険があります。帰還は安全です。</p>':''}
      <div class="choices">${t.cards.map((m,i)=>btn('act',i,'<img class="move-art" src="./assets/guild/'+illustrations[m]+'.webp" alt=""><span><strong>'+G.moves[m]+'</strong><small>'+hints[m]+'</small></span>','choice expedition-move')).join('')}</div>
      <div class="actions">${btn('back',0,'戦利品を持ち帰る','secondary',!t.steps)}<small>金貨 +${t.gold} ／ 武器 ${t.gear.length}本</small></div></div>`;
  }
  let rosterOpen=false;
  function render(){
    const t=s.trip;
    document.querySelector('#trail-sound').textContent='効果音 '+(sound?'オン':'オフ');
    if(s.show){root.innerHTML='<section class="hero trailhead"><div><span class="stamp">灯守のギルド</span><h1>星灯りの旅団</h1></div></section>'+revealBoard();return;}
    root.innerHTML=`<section class="hero trailhead"><div><span class="stamp">星灯りの旅団</span><h1>自由遠征</h1><p>${Math.floor(s.month/12)+1}年目 ・ ${s.month%12+1}月 ／ 金貨 ${s.gold} ／ 訓練場 Lv.${s.hall}</p></div></section>
      ${warning?'<p>'+warning+'</p>':''}<div class="trailgrid"><section>${t?field():base()}</section><aside>
      ${!t?`<section class="sheet"><div class="heading"><h2>ギルドの成長</h2></div><div class="choices">
      ${btn('hire',0,'契約書を取り寄せる　10 G','choice',s.gold<10||s.roster.length>=12)}
      <details><summary>契約ランクと抽選率</summary><p>${G.odds(s).map((v,i)=>G.grades[i]+' '+(100*v).toFixed(2)+'%').join(' ／ ')}。訓練場に応じて変化します。</p></details>
      ${btn('hall',0,'訓練場を強化　'+G.cost(s)+' G','choice',s.gold<G.cost(s))}
      ${s.hand<5?btn('hand',0,'手札枠を増やす　'+30*s.hand+' G','choice',s.gold<30*s.hand):''}</div><p class="note">訓練場で全員の経験と能力上限が伸び、有望な新人も増えます。</p></section>`:''}
      <section class="sheet"><h2>旅団の記録</h2><p class="hint">皆伝した技　${s.scrolls.map(k=>G.arts[k]).join('・')||'まだありません'}</p>${s.news.slice(0,5).map(v=>'<p class="last">'+esc(v)+'</p>').join('')}</section>
      </aside></div>`;
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    rosterOpen=!!document.querySelector('#roster')?.open;
    const a=b.dataset.a,n=Number(b.dataset.n);
    if(s.show){
      const q=s.show;
      if(a==='dismiss'&&q.opened===q.items.length)s.show=null;
      else if(a==='inspect'&&n>=0&&n<q.opened)q.focus=n;
      else if((a==='open'||a==='all')&&q.opened<q.items.length){
        q.opened=a==='all'?q.items.length:q.opened+1;
        q.focus=a==='all'?q.items.reduce((best,v,i)=>presentation(v).g>presentation(q.items[best]).g?i:best,0):q.opened-1;
        ring(presentation(q.items[q.focus]).g>=3);
      }else return;
      save();render();root.querySelector('.draw-caption .primary')?.focus({preventScroll:true});return;
    }
    if(a==='album'){beginShow('旅団の契約名鑑',s.roster.map(contract));save();render();window.scrollTo(0,0);return;}
    if(a==='viewWeapon'){const entry=weaponCollection().find(w=>w.tier===n);if(!entry)return;beginShow('武器の名鑑',[entry]);s.show.opened=1;save();render();window.scrollTo(0,0);return;}
    const ops={party:()=>G.pick(s,n,'party'),dispatch:()=>G.pick(s,n,'dispatch'),send:()=>G.send(s),start:()=>G.start(s),act:()=>G.act(s,n),back:()=>G.back(s)};
    if(!(ops[a]?ops[a]():G.manage(s,a,n)))return;
    if(a==='hire')beginShow('冒険者の契約', [contract(s.roster.at(-1))]);
    if(a==='act'&&s.finds?.length){
      beginShow(s.finds[0].kind==='master'?'奥義皆伝':'宝箱の鑑定',s.finds);delete s.finds;
    }
    if(s.show)window.scrollTo(0,0);
    save();render();if(['start','back'].includes(a)||a==='act'&&!s.trip)window.scrollTo(0,0);
  });
  root.addEventListener('change',e=>{if(e.target.dataset.teacher){who(+e.target.dataset.teacher).student=Number(e.target.value)||null;save();}});
  document.querySelector('#trail-sound').onclick=()=>{
    sound=!sound;try{localStorage.setItem('starfall.trail.sound',sound?'on':'off');}catch{}
    if(sound)ring(false);render();
  };
  save();render();
})();
