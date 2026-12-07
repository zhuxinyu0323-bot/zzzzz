(() => {
  'use strict';
  const cfg = window.ZZ_DRAW_CONFIG || {maxTeams:16};
  const ROUND_NAMES = {16:'十六强',8:'八强',4:'四强',2:'总决赛'};
  let TEAM_COUNT = 16;
  const STORAGE = 'zz-esports-random-draw-v1';
  const $ = (id) => document.getElementById(id);
  const els = {list:$('teamList'), count:$('teamCount'), event:$('eventName'), batch:$('batchInput'), import:$('importBtn'), clear:$('clearBtn'), demo:$('demoBtn'), draw:$('drawBtn'), drawText:$('drawBtnText'), stage:$('drawStage'), stagePanel:document.querySelector('.stage-panel'), stageStatus:$('stageStatus'), message:$('stageMessage'), reveal:$('matchReveal'), lockBanner:$('lockBanner'), lockHash:$('lockHash'), modal:$('confirmModal'), confirm:$('confirmLock'), cancel:$('cancelLock'), bracket:$('bracketShell'), bracketState:$('bracketState'), bracketHint:$('bracketHint'), export:$('exportBtn'), records:$('recordsList'), pill:$('connectionPill'), toast:$('toast')};
  const demoTeams = ['紫电战队','星火电竞','深渊猎手','极光先锋','无畏之刃','量子风暴','苍穹骑士','暗影突袭','霓虹战魂','雷霆觉醒','幻境旅团','破晓军团','烈焰核心','冰封王座','虚空行者','超频玩家'];
  const blankState = () => ({event:'ZZ 电竞邀请赛',teams:Array(TEAM_COUNT).fill(''),matches:null,progress:[],locked:false,hash:'',lockedAt:'',animation:false});
  let state = blankState();
  let toastTimer;
  const picker = document.createElement('select');
  picker.id = 'drawRound';
  picker.className = 'text-input';
  picker.innerHTML = [16,8,4].map(count => `<option value="${count}">${ROUND_NAMES[count]} · ${count} 支战队</option>`).join('');
  const label = document.createElement('label');
  label.className = 'field-label';
  label.htmlFor = picker.id;
  label.textContent = '赛事轮次';
  document.querySelector('label[for="eventName"]').before(label,picker);
  const roundDescription = () => `${ROUND_NAMES[TEAM_COUNT]} · ${TEAM_COUNT} 支战队 · ${TEAM_COUNT/2} 组对阵`;
  const stateKey = () => TEAM_COUNT === 16 ? STORAGE : `${STORAGE}:round:${TEAM_COUNT}`;
  function readSaved(){try{const v=JSON.parse(localStorage.getItem(stateKey()));if(v&&Array.isArray(v.teams)){state={...state,...v,animation:false};state.teams=Array.from({length:TEAM_COUNT},(_,i)=>v.teams[i]||'')}}catch(_){}}
  function save(){const {animation,...persisted}=state;localStorage.setItem(stateKey(),JSON.stringify(persisted))}
  function invalidateDraw(){if(!state.matches)return;state.matches=null;state.progress=[];state.hash='';state.lockedAt='';renderBracket();setStageMessage('队伍名单已更新','请重新抽签生成对阵');els.stageStatus.textContent='等待重新抽签';renderLock()}
  function toast(msg){els.toast.textContent=msg;els.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove('show'),2600)}
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function renderTeams(){els.list.innerHTML='';state.teams.forEach((name,i)=>{const row=document.createElement('label');row.className='team-row';row.innerHTML=`<span class="team-num">${String(i+1).padStart(2,'0')}</span><input maxlength="40" aria-label="战队 ${i+1}" placeholder="战队 ${String(i+1).padStart(2,'0')}" value="${escapeHtml(name)}" ${state.locked?'disabled':''}>`;const input=row.querySelector('input');input.addEventListener('input',()=>{state.teams[i]=input.value;invalidateDraw();updateCount();save()});els.list.append(row)});els.event.value=state.event||'';els.event.disabled=state.locked;updateCount()}
  function updateCount(){const n=state.teams.filter(x=>x.trim()).length;els.count.innerHTML=`${String(n).padStart(2,'0')} <small>/ ${TEAM_COUNT}</small>`;els.draw.disabled=state.locked||state.animation||n!==TEAM_COUNT;els.drawText.textContent=state.locked?'抽签结果已锁定':state.animation?'正在揭晓…':state.matches?'重新随机抽签':'开始随机抽签';if(n===TEAM_COUNT&&!state.matches)els.stageStatus.innerHTML=`${TEAM_COUNT} 支战队已就位 <i>●</i>`;else if(!state.matches)els.stageStatus.textContent=`等待队伍就位 · ${n}/${TEAM_COUNT}`}
  function cryptoRandomInt(max){const range=0x100000000,limit=range-range%max,arr=new Uint32Array(1);do{crypto.getRandomValues(arr)}while(arr[0]>=limit);return arr[0]%max}
  function shuffled(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=cryptoRandomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
  function parseBatch(text){return text.split(/[\n\r,，、;；\t ]+/).map(x=>x.trim()).filter(Boolean)}
  function normalizeMatchups(teams){return Array.from({length:teams.length/2},(_,i)=>({teams:[teams[2*i],teams[2*i+1]],winner:null}))}
  function setStageMessage(title,sub){els.message.innerHTML=`<span class="stage-icon">✳</span><b>${escapeHtml(title)}</b><small>${escapeHtml(sub)}</small>`}
  const sourceNote = document.createElement('div');
  sourceNote.className = 'entry-note';
  sourceNote.hidden = true;
  els.list.before(sourceNote);
  function renderControls(){
    const busy = state.animation || els.confirm.disabled;
    picker.disabled = busy;
    for(const input of [els.event,els.batch,els.import,els.clear,els.demo,...els.list.querySelectorAll('input')]){
      input.disabled = state.locked || busy;
    }
    if(state.source){
      for(const input of [els.event,els.batch,els.import,els.demo,...els.list.querySelectorAll('input')])input.disabled=true;
    }
    sourceNote.hidden=!state.source;
    sourceNote.textContent=state.source ? '晋级名单来源 · '+state.event+' · 十六强校验 '+state.source.slice(0,12) : '';
    updateCount();
    if(busy)els.draw.disabled = true;
  }
  function renderRound(){
    picker.value = String(TEAM_COUNT);
    document.querySelector('.entry-panel .panel-title p').textContent = `准备好 ${TEAM_COUNT} 支队伍，冠军之路由此开启。`;
    document.querySelector('.entry-note').textContent = 'ⓘ 队名顺序不会影响抽签公平性。';
    document.querySelector('.footer-version').textContent = `v1.1 · ${TEAM_COUNT} TEAMS`;
    document.querySelector('.hint-right').textContent = `${ROUND_NAMES[TEAM_COUNT]} · ${TEAM_COUNT/2} 组对阵`;
    els.batch.value = state.batch || '';
    els.reveal.innerHTML = '';
    renderTeams();
    renderControls();
    renderBracket();
    renderLock();
    setStageMessage(state.matches ? (state.locked ? '抽签结果已锁定' : '对阵已准备就绪') : '准备开始抽签',roundDescription());
    if(state.matches&&!state.locked)els.stageStatus.innerHTML='抽签结果已揭晓 <i>●</i>';
  }
  async function runDraw(){if(state.animation||els.confirm.disabled)return;const names=state.teams.map(x=>x.trim());if(names.some(x=>!x)){toast('请先完整录入所有战队');return}if(new Set(names.map(x=>x.toLocaleLowerCase())).size!==names.length){toast('队名不能重复，请检查名单');return}if(state.locked)return;state.animation=true;renderControls();els.export.disabled=true;els.stagePanel.classList.add('drawing');els.draw.disabled=true;els.stageStatus.innerHTML='抽签进行中 <i>●</i>';const result=normalizeMatchups(shuffled(names));for(let i=0;i<result.length;i++){const a=result[i].teams;els.stagePanel.classList.remove('revealing');setStageMessage(`第 ${i+1} 场对决揭晓`,`${String(i+1).padStart(2,'0')} / ${result.length} · MATCHUP REVEAL`);await new Promise(r=>setTimeout(r,420));els.reveal.innerHTML=`<span class="reveal-team">${escapeHtml(a[0])}</span><span class="reveal-vs">VS</span><span class="reveal-team">${escapeHtml(a[1])}</span>`;els.stagePanel.classList.add('revealing');await new Promise(r=>setTimeout(r,720))}els.stagePanel.classList.remove('drawing','revealing');state.matches=result;state.progress=Array.from({length:Math.log2(TEAM_COUNT)},()=>[]);state.animation=false;state.locked=false;state.hash='';renderBracket();renderLock();save();renderControls();els.stageStatus.innerHTML='抽签结果已揭晓 <i>●</i>';setStageMessage(`${TEAM_COUNT/2} 组对阵，正式诞生`, `${ROUND_NAMES[TEAM_COUNT]}对阵已生成 · 记录胜者推进赛事`);toast('抽签完成！可以记录胜者，或锁定并公开结果。')}
  function getRounds(){if(!state.matches)return[];const rounds=[state.matches.map(m=>({...m,teams:[...m.teams]}))];while(rounds[rounds.length-1].length>1){const prev=rounds[rounds.length-1],ri=rounds.length;const winners=state.progress?.[ri-1]||[];rounds.push(Array.from({length:prev.length/2},(_,i)=>({teams:[winners[2*i]||'待定',winners[2*i+1]||'待定'],winner:winners[2*i]&&winners[2*i+1]?(state.progress?.[ri]?.[i]||null):null})));}rounds.forEach((round,ri)=>{if(ri===0)return;round.forEach((m,mi)=>{m.winner=state.progress?.[ri]?.[mi]||null})});return rounds}
  function renderBracket(){if(!state.matches){els.bracket.innerHTML=`<div class="bracket-placeholder"><div class="placeholder-mark">◈</div><b>对阵图即将揭晓</b><span>完成随机抽签后，${ROUND_NAMES[TEAM_COUNT]}晋级之路将在此展开。</span></div>`;els.bracketState.textContent='等待抽签结果';els.bracketHint.hidden=true;els.export.disabled=true;return}const rounds=getRounds(),names=rounds.map((_,i)=>ROUND_NAMES[TEAM_COUNT/2**i]);let html=`<div class="bracket-grid" style="grid-template-columns:repeat(${rounds.length},minmax(175px,1fr));min-width:${rounds.length*175+(rounds.length-1)*16}px">`;rounds.forEach((round,ri)=>{html+=`<div class="round-column"><div class="round-heading">${names[ri]||`第 ${ri+1} 轮`} <span>${round.length} MATCH${round.length===1?'':'ES'}</span></div><div class="round-matches">`;round.forEach((match,mi)=>{html+=`<div class="match-card ${ri===rounds.length-1?'final-card':''}"><span class="match-number">${ri+1}.${String(mi+1).padStart(2,'0')}</span>`;match.teams.forEach((team,ti)=>{const isReady=ri===0||round[mi].teams[ti]!=='待定';const selected=match.winner===team&&team!=='待定';const classes=['match-team',selected?'winner':'',match.winner&& !selected?'loser':'',isReady&&!state.locked&&team!=='待定'?'selectable':'',team==='待定'?'empty':''].filter(Boolean).join(' ');html+=`<div class="${classes}" data-round="${ri}" data-match="${mi}" data-team="${ti}" title="${isReady&&!state.locked?'点击记录该队获胜':''}">${escapeHtml(team)}</div>`});html+='</div>'});if(ri===rounds.length-1){const champion=round[0].winner;html+=`<div class="champion-card"><span>${champion?'♛':'♔'}</span>${champion?`<b>${escapeHtml(champion)}</b><small>TOURNAMENT CHAMPION</small>`:'冠军将在决赛后诞生'}</div>`}html+='</div></div>'});html+='</div>';els.bracket.innerHTML=html;els.bracket.querySelectorAll('.match-team.selectable').forEach(el=>el.addEventListener('click',()=>chooseWinner(+el.dataset.round,+el.dataset.match,+el.dataset.team)));els.bracketState.textContent=state.locked?'结果已锁定 · 赛事进行中':'点击队伍记录获胜者';els.bracketHint.hidden=false;els.export.disabled=false}
  function chooseWinner(ri,mi,ti){if(state.locked||state.animation||els.confirm.disabled)return;const rounds=getRounds(),match=rounds[ri][mi],winner=match.teams[ti];if(!winner||winner==='待定')return;if(state.progress[ri]?.[mi]===winner)return;state.progress[ri][mi]=winner;for(let r=ri+1,m=Math.floor(mi/2);r<state.progress.length;r++,m=Math.floor(m/2))state.progress[r][m]=null;save();renderBracket()}
  function renderLock(){els.lockBanner.hidden=!state.locked;els.lockHash.textContent=state.hash;els.lockHash.style.overflowWrap='anywhere';lockButton.hidden=!state.matches||state.locked||state.animation;if(state.locked){els.draw.disabled=true;els.drawText.textContent='抽签结果已锁定';els.stageStatus.innerHTML='结果已锁定 <i>●</i>';renderBracket();els.bracketHint.hidden=true}}
  async function digestRecord(){const payload=JSON.stringify({event:state.event,teams:state.teams.map(x=>x.trim()),matches:state.matches,progress:state.progress,lockedAt:state.lockedAt});const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('')}
  async function confirmLock(){
    if(state.locked||state.animation||!state.matches||els.confirm.disabled)return;
    els.confirm.disabled=true;
    els.modal.hidden=true;
    renderControls();
    try {
      state.lockedAt=new Date().toISOString();
      state.hash=await digestRecord();
      const payload=recordPayload();
      const records=getLocalRecords().filter(r=>r.lock_hash!==payload.lock_hash);
      setLocalRecords([payload,...records]);
      state.locked=true;
      save();
      renderLock();
      const published=await publishRecord(payload);
      toast(published?'赛事结果已锁定并公开。':'结果已锁定并保存在本机，公开记录暂未同步。');
    } catch(error){
      console.warn(error);
      toast('锁定时发生错误，请检查浏览器存储后重试。');
    } finally {
      els.confirm.disabled=false;
      renderControls();
    }
  }
  function startNewTournament(){
    if(els.confirm.disabled)return;
    state=blankState();
    save();
    renderRound();
    toast('新赛事已创建，历史记录仍会保留。');
    $('draw').scrollIntoView({behavior:'smooth'});
  }
  function configReady(){return cfg.supabaseUrl&&cfg.supabaseAnonKey}
  function getLocalRecords(){try{return JSON.parse(localStorage.getItem(STORAGE+':records')||'[]')}catch(_){return[]}}
  function setLocalRecords(records){localStorage.setItem(STORAGE+':records',JSON.stringify(records))}
  async function supabaseRequest(path,options={}){const url=cfg.supabaseUrl.replace(/\/$/,'');const response=await fetch(`${url}/rest/v1/${path}`,{...options,headers:{'apikey':cfg.supabaseAnonKey,'Authorization':`Bearer ${cfg.supabaseAnonKey}`,'Content-Type':'application/json',...(options.headers||{})}});if(!response.ok)throw new Error(`Supabase request failed (${response.status})`);return response.status===204?null:response.json()}
  function recordPayload(){return{event_name:state.event||'ZZ 电竞赛事',team_count:TEAM_COUNT,teams:state.teams.map(x=>x.trim()),matches:state.matches,progress:state.progress,lock_hash:state.hash,locked_at:state.lockedAt}}
  async function publishRecord(payload){
    let published=false;
    if(configReady()){
      try{
        await supabaseRequest('draw_records',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(payload)});
        published=true;
      }catch(error){console.warn(error)}
    }
    await loadRecords();
    return published;
  }
  function qualifierMarkup(record){
    if(record.team_count!==16||!Array.isArray(record.matches)||record.matches.length!==8||
       !record.matches.every(m=>Array.isArray(m?.teams)&&m.teams.length===2&&m.teams.every(t=>typeof t==='string'&&t.trim()))||
       new Set(record.matches.flatMap(m=>m.teams.map(t=>t.trim().toLocaleLowerCase()))).size!==16)return '';
    return `<div class="qualifier-panel" style="flex-basis:100%">
      <p>每场选择一支晋级队伍，选满 8 支后进入八强抽签。</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px">
        ${record.matches.map((m,i)=>{
          const winner=record.progress?.[0]?.[i]||m.winner;
          return `<label class="field-label" style="margin:0">第 ${i+1} 场
            <select class="text-input" data-qualifier="${i}">
              <option value="">选择胜队</option>
              ${m.teams.map((name,j)=>`<option value="${j}" ${name===winner?'selected':''}>${escapeHtml(name)}</option>`).join('')}
            </select></label>`;
        }).join('')}
      </div>
      <button class="outline-button" style="margin-top:10px" data-advance>带入八强抽签</button>
    </div>`;
  }
  function useQualifiers(record,teams){
    if(state.animation||els.confirm.disabled){toast('请等待当前操作完成');return}
    if(teams.length!==8||new Set(teams.map(name=>name.trim().toLocaleLowerCase())).size!==8)return;
    if(TEAM_COUNT!==8){
      TEAM_COUNT=8;
      state=blankState();
      readSaved();
    }
    const same=state.source===record.lock_hash&&teams.every((name,i)=>name===state.teams[i]);
    if(!same&&state.locked){
      renderRound();
      toast('当前八强结果已锁定。如需另开一场，请先创建新赛事。');
    }else if(same){
      renderRound();
    }else{
      if((state.matches||state.teams.some(name=>name.trim()))&&!window.confirm('用这 8 支晋级队伍替换当前未锁定的八强名单和对阵？')){
        renderRound();
        return;
      }
      state={...blankState(),event:record.event_name||'ZZ 电竞赛事',teams,source:record.lock_hash};
      save();
      renderRound();
      toast('已带入 8 支晋级队伍，可以开始八强抽签。');
    }
    localStorage.setItem(STORAGE+':active-round','8');
    const url=new URL(window.location.href);
    url.searchParams.set('round','8');
    window.history.replaceState(null,'',url);
    $('draw').scrollIntoView({behavior:'smooth'});
  }
  function bindQualifiers(detail,record){
    const button=detail.querySelector('[data-advance]');
    if(!button)return;
    const fields=[...detail.querySelectorAll('[data-qualifier]')];
    const selected=()=>fields.filter(field=>field.value!=='');
    function update(){
      button.disabled=selected().length!==8;
      button.textContent=`带入八强抽签 · ${selected().length}/8`;
    }
    fields.forEach(field=>field.addEventListener('change',update));
    button.addEventListener('click',()=>useQualifiers(record,selected().map(field=>record.matches[Number(field.dataset.qualifier)].teams[Number(field.value)])));
    update();
  }
  async function loadRecords(){els.pill.querySelector('span').textContent=configReady()?'公开云端':'本地演示';let records=[];if(configReady()){try{records=await supabaseRequest('draw_records?select=id,event_name,team_count,teams,matches,progress,locked_at,lock_hash&order=locked_at.desc&limit=30')}catch(e){console.warn(e);records=getLocalRecords();toast('暂时无法连接公开记录服务，显示本地记录')}}else records=getLocalRecords();const history=new Map([...getLocalRecords(),...records].map(r=>[r.lock_hash,r]));records=[...history.values()].sort((a,b)=>new Date(b.locked_at)-new Date(a.locked_at));if(!records.length){els.records.innerHTML='<div class="records-empty"><span>◷</span><b>还没有公开赛事记录</b><small>完成一场抽签并锁定结果后，记录将显示在这里。</small></div>';return}els.records.innerHTML=records.map((r,i)=>`<article class="record-row"><div><div class="record-title">${escapeHtml(r.event_name||'ZZ 电竞赛事')}</div><div class="record-meta">${escapeHtml(new Date(r.locked_at).toLocaleString('zh-CN'))} · 校验 ${escapeHtml((r.lock_hash||'').slice(0,12))}…</div></div><div class="record-count">${ROUND_NAMES[r.team_count]||''} · ${escapeHtml(r.team_count||16)} TEAMS</div><button class="record-status" data-record="${i}">${r.team_count===16?'选晋级队伍':'查看对阵'}</button><div class="record-detail" id="recordDetail${i}" hidden><span>SHA-256 ${escapeHtml(r.lock_hash||'')}</span>${(r.matches||[]).map((m,j)=>`<span>${String(j+1).padStart(2,'0')}　${escapeHtml(m.teams?.[0]||'')} <b>VS</b> ${escapeHtml(m.teams?.[1]||'')}</span>`).join('')}${qualifierMarkup(r)}</div></article>`).join('');els.records.querySelectorAll('[data-record]').forEach(button=>{
      const record=records[button.dataset.record];
      const detail=$(`recordDetail${button.dataset.record}`);
      const openLabel=button.textContent;
      bindQualifiers(detail,record);
      button.addEventListener('click',()=>{
        detail.hidden=!detail.hidden;
        button.textContent=detail.hidden?openLabel:'收起对阵';
      });
    });
  }
  function exportBracket(){if(!state.matches)return;const rounds=getRounds(),width=2000,height=900,pad=40;const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const c=canvas.getContext('2d');const bg=c.createLinearGradient(0,0,width,height);bg.addColorStop(0,'#0a0915');bg.addColorStop(1,'#10152b');c.fillStyle=bg;c.fillRect(0,0,width,height);c.fillStyle='#aa66ff';c.font='700 13px Arial';c.fillText('ZZ ESPORTS  /  RANDOM DRAW',pad,34);c.fillStyle='#f7f2ff';c.font='800 25px Arial';c.fillText(state.event||'ZZ 电竞赛事',pad,74);c.fillStyle='#77cfff';c.font='600 12px Arial';c.fillText(`${TEAM_COUNT} TEAMS   ·   LOCKED ${state.locked?'✓':''}   ·   ${state.lockedAt?new Date(state.lockedAt).toLocaleString('zh-CN'):'UNLOCKED'}`,pad,99);const names=rounds.map((_,i)=>ROUND_NAMES[TEAM_COUNT/2**i]),left=pad,top=158,gap=50,roundW=(width-2*pad-(rounds.length-1)*gap)/rounds.length,available=680,boxH=65;rounds.forEach((round,ri)=>{const x=left+ri*(roundW+gap);c.fillStyle='#bda0dc';c.font='700 13px Arial';c.fillText(names[ri]||`第 ${ri+1} 轮`,x,top-18);round.forEach((m,mi)=>{const y=top+mi*available/round.length+(available/round.length-boxH)/2;c.fillStyle='#151424';c.strokeStyle=ri===rounds.length-1?'#9c5cc8':'#38344d';c.lineWidth=1;c.beginPath();c.roundRect(x,y,roundW,boxH,7);c.fill();c.stroke();m.teams.forEach((t,ti)=>{const yy=y+12+ti*26;c.fillStyle=m.winner===t?'#a8f3b6':'#e4dfec';c.font=(m.winner===t?'700':'500')+' 14px Arial';c.fillText((t||'待定').slice(0,25),x+14,yy+11);if(m.winner===t){c.fillStyle='#82e99b';c.fillText('✓',x+roundW-25,yy+11)}});if(ri<rounds.length-1){c.strokeStyle='#4a405c';c.beginPath();c.moveTo(x+roundW,y+boxH/2);c.lineTo(x+roundW+gap,y+boxH/2);c.stroke()}})});const champion=rounds.at(-1)?.[0]?.winner;if(champion){c.fillStyle='#dcb3ff';c.font='700 14px Arial';c.fillText(`♛ 冠军：${champion}`,width-280,height-24)}c.fillStyle='#77738a';c.font='10px Arial';c.fillText(`公平抽签 · SHA-256 校验 ${state.hash?state.hash.slice(0,20):'未锁定'}`,pad,height-22);const a=document.createElement('a');a.download=`${(state.event||'ZZ赛事').replace(/[\\/:*?"<>|]/g,'_')}-${ROUND_NAMES[TEAM_COUNT]}对阵图.png`;a.href=canvas.toDataURL('image/png');a.click()}
  els.event.addEventListener('input',()=>{state.event=els.event.value;save()});els.import.addEventListener('click',()=>{if(state.locked)return;const incoming=parseBatch(els.batch.value);if(!incoming.length){toast('请先在批量粘贴框中输入队名');return}const vacancies=state.teams.map((x,i)=>x.trim()? -1:i).filter(i=>i>=0),capacity=vacancies.length,imported=Math.min(incoming.length,capacity);for(const name of incoming.slice(0,capacity))state.teams[vacancies.shift()]=name;invalidateDraw();renderTeams();save();els.batch.value='';state.batch='';save();toast(imported<incoming.length?`已导入 ${imported} 支；当前名额上限为 ${TEAM_COUNT} 支`:`已导入 ${imported} 支队伍`)});els.clear.addEventListener('click',()=>{if(state.locked){toast('结果已锁定，无法更改');return}delete state.source;state.teams=Array(TEAM_COUNT).fill('');state.matches=null;state.progress=[];renderTeams();renderControls();renderBracket();renderLock();setStageMessage('准备开始抽签',roundDescription());save()});els.demo.addEventListener('click',()=>{if(state.locked)return;state.teams=Array.from({length:TEAM_COUNT},(_,i)=>demoTeams[i]||`ZZ 战队 ${String(i+1).padStart(2,'0')}`);invalidateDraw();renderTeams();save();toast('示例战队已载入')});els.draw.addEventListener('click',runDraw);els.confirm.addEventListener('click',confirmLock);els.cancel.addEventListener('click',()=>els.modal.hidden=true);els.modal.addEventListener('click',e=>{if(e.target===els.modal)els.modal.hidden=true});els.export.addEventListener('click',exportBracket);$('refreshRecords').addEventListener('click',loadRecords);
  els.draw.addEventListener('contextmenu',e=>e.preventDefault());
  const lockButton=document.createElement('button');lockButton.className='outline-button';lockButton.textContent='🔒 锁定并公开结果';lockButton.id='lockButton';lockButton.style.margin='0 20px 16px auto';lockButton.hidden=true;els.stagePanel.append(lockButton);lockButton.addEventListener('click',()=>{if(state.matches&&!state.locked)els.modal.hidden=false});
  $('newTournamentBtn').addEventListener('click',startNewTournament);
  const observer=new MutationObserver(()=>{lockButton.hidden=!state.matches||state.locked||state.animation});observer.observe(els.stagePanel,{attributes:true,attributeFilter:['class']});
  picker.addEventListener('change',()=>{
    if(state.animation||els.confirm.disabled)return;
    TEAM_COUNT=Number(picker.value);
    state=blankState();
    readSaved();
    localStorage.setItem(STORAGE+':active-round',String(TEAM_COUNT));
    renderRound();
  });
  els.batch.addEventListener('input',()=>{state.batch=els.batch.value;save()});
  const savedRound=Number(localStorage.getItem(STORAGE+':active-round'));
  const requestedRound=Number(new URLSearchParams(window.location.search).get('round'));
  if([16,8,4].includes(requestedRound))TEAM_COUNT=requestedRound;
  else if([16,8,4].includes(savedRound))TEAM_COUNT=savedRound;
  readSaved();
  renderRound();
  loadRecords();
})();
