(function(){
  'use strict';
  const G=Trail,root=document.querySelector('#game'),key='starfall.free-expedition.v1';
  let s,warning='',allowSave=true;
  try{const raw=localStorage.getItem(key);s=raw?JSON.parse(raw):null;if(s&&(s.v!==1||!Array.isArray(s.roster)))throw Error();}
  catch{allowSave=false;warning='保存記録を読み込めません。一時プレイ中です。';s=null;}
  s??=G.initial(crypto.getRandomValues(new Uint32Array(1))[0]);
  function save(){try{if(allowSave)localStorage.setItem(key,JSON.stringify(s));else throw Error();}catch{document.querySelector('#save').textContent='一時プレイ';}}
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(a,n,label,style='secondary',off=false)=>`<button data-a="${a}" data-n="${n}" class="${style}" ${off?'disabled':''}>${label}</button>`;
  const pic=p=>`<img class="portrait" src="./assets/guild/role-${p.role}.webp" alt="${G.roles[p.role]}">`;
  const cond=p=>['元気','軽傷','重傷'][p.hurt];
  const who=id=>G.person(s,id);
  function tokens(ids){return '<div class="partyrow">'+ids.map(who).filter(Boolean).map(p=>`<div class="token">${pic(p)}<b>${esc(p.name)}</b><small>${G.roles[p.role]} ・ ${cond(p)}</small><small>${G.arts[p.role]} ${G.level(p,p.role)?'Lv.'+G.level(p,p.role):'修行中'}</small></div>`).join('')+'</div>';}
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
    return `<article class="member">${pic(p)}<div class="bio"><b>${esc(p.name)}　${G.roles[p.role]}</b>
      <p>${G.age(s,p)}歳 ／ ${cond(p)} ／ ${['標準','秀才','天才'][p.talent]} ／ 力量 ${p.power} ／ 武器 +${p.weapon}</p>
      ${skills}<div class="actions">${btn('party',p.id,on?'✓ 出撃隊':'出撃へ','pill',away||(!on&&(p.hurt===2||s.party.length>=3)))}
      ${btn('dispatch',p.id,away?'派遣中':second?'✓ 派遣候補':'派遣へ','pill',away||p.retiring||(!second&&(p.hurt===2||s.dispatch.length>=2)))}
      ${s.armory.some(v=>v>p.weapon)?btn('gear',p.id,'強い武器を装備','pill',away):''}</div>${mentor}
      ${p.retiring?'<p>引退を希望。最後に出撃するか、ここで見送れます。</p>'+btn('retire',p.id,'引退を見送る','pill'):''}</div></article>`;
  }
  function base(){
    return `<div class="sheet"><div class="heading"><h2>遠征の支度</h2><span>第${s.depth}層</span></div>
      <p class="hint">1〜3人で出発。行動札を選んで仲間を育て、戦利品を持ち帰ろう。</p>${tokens(s.party)}
      <div class="actions">${btn('start',0,'森に出発','primary',!s.party.length||s.party.some(id=>who(id).hurt===2))}
      ${s.record?btn('depth',Math.max(1,s.depth-1),'浅い層へ','pill',s.depth===1)+btn('depth',s.depth+1,'深い層へ','pill',s.depth>s.record):''}</div>
      ${!s.roster.some(v=>v.hurt<2&&!s.mission?.ids.includes(v.id))?btn('aid',0,'救護所の援助を受ける','primary'):''}
      <p class="last" role="status">${esc(s.last||'最初の目標は、新人の得意技を1つ習得すること。')}</p></div>
      <details class="sheet" id="roster" ${rosterOpen?'open':''}><summary>出撃・派遣の編成　${s.roster.length}人</summary>
      <p class="hint">出撃枠を外すと別の仲間を選べます。留守組は自動で自主稽古か療養。皆伝者は弟子を指導します。</p>
      ${s.roster.map(member).join('')}<div class="actions">${btn('send',0,'派遣依頼に送る','primary',!s.dispatch.length||!!s.mission)}</div>
      <p>${s.mission?'派遣隊の帰還まで '+s.mission.left+'手':'派遣は1〜2人。遠征が3手進むと金貨と経験を持ち帰ります。'}</p></details>`;
  }
  function field(){
    const t=s.trip,team=t.ids.map(who).filter(Boolean),risk=team.filter(p=>p.hurt===2);
    const hints={train:'安全に経験と得意技の熟練を獲得',fight:'全員が実戦経験。負傷の可能性あり',loot:'武器を1本鑑定。まれに希少武器',rest:'全員の軽傷を回復',scout:'次の戦闘の戦力 +6。斥候・星詠みは熟練も獲得',boss:'突破で次の層を開放。敗北・負傷の危険',study:'ギルドに残った技を稽古'};
    return `<div class="sheet"><div class="heading"><h2>森の第${t.depth}層</h2><span>${t.steps} / 6 手</span></div>${tokens(t.ids)}
      <p class="last" role="status">${esc(t.last||'森の入口に着いた。最初の行動を選ぼう。')}</p>
      ${risk.length?'<p class="danger">'+risk.map(v=>esc(v.name)).join('・')+'は重傷。次の戦闘で死亡する危険があります。帰還は安全です。</p>':''}
      <div class="choices">${t.cards.map((m,i)=>btn('act',i,'<span><strong>'+G.moves[m]+'</strong><small>'+hints[m]+'</small></span>','choice')).join('')}</div>
      <div class="actions">${btn('back',0,'戦利品を持ち帰る','secondary',!t.steps)}<small>金貨 +${t.gold} ／ 武器 ${t.gear.length}本</small></div></div>`;
  }
  let rosterOpen=false;
  function render(){
    const t=s.trip;
    root.innerHTML=`<section class="hero trailhead"><div><span class="stamp">星灯りの旅団</span><h1>自由遠征</h1><p>${Math.floor(s.month/12)+1}年目 ・ ${s.month%12+1}月 ／ 金貨 ${s.gold} ／ 訓練場 Lv.${s.hall}</p></div></section>
      ${warning?'<p>'+warning+'</p>':''}<div class="trailgrid"><section>${t?field():base()}</section><aside>
      ${!t?`<section class="sheet"><div class="heading"><h2>ギルドの成長</h2></div><div class="choices">
      ${btn('hire',0,'契約書を開く　10 G','choice',s.gold<10||s.roster.length>=12)}
      ${btn('hall',0,'訓練場を強化　'+G.cost(s)+' G','choice',s.gold<G.cost(s))}
      ${s.hand<5?btn('hand',0,'手札枠を増やす　'+30*s.hand+' G','choice',s.gold<30*s.hand):''}</div><p class="note">訓練場で全員の経験と能力上限が伸び、有望な新人も増えます。</p></section>`:''}
      <section class="sheet"><h2>旅団の記録</h2><p class="hint">皆伝した技　${s.scrolls.map(k=>G.arts[k]).join('・')||'まだありません'}</p>${s.news.slice(0,5).map(v=>'<p class="last">'+esc(v)+'</p>').join('')}</section>
      </aside></div>`;
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    rosterOpen=!!document.querySelector('#roster')?.open;
    const a=b.dataset.a,n=Number(b.dataset.n);
    const ops={party:()=>G.pick(s,n,'party'),dispatch:()=>G.pick(s,n,'dispatch'),send:()=>G.send(s),start:()=>G.start(s),act:()=>G.act(s,n),back:()=>G.back(s)};
    if(!(ops[a]?ops[a]():G.manage(s,a,n)))return;
    save();render();if(['start','back'].includes(a)||a==='act'&&!s.trip)window.scrollTo(0,0);
  });
  root.addEventListener('change',e=>{if(e.target.dataset.teacher){who(+e.target.dataset.teacher).student=Number(e.target.value)||null;save();}});
  save();render();
})();
