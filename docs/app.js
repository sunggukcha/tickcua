'use strict'
const $ = name => document.getElementById(name)
const data = JSON.parse($('payload').textContent)
$('payload').remove()
const set = (name, value) => { $(name).textContent = value }
const displayMs = v => v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const all = selector => Array.from(document.querySelectorAll(selector))
const ko = false
const t = en => en
const el = (tag,cls,text) => {
  const v = document.createElement(tag)
  if (cls) v.className = cls
  if (text != null) v.textContent = text
  return v
}
function unpack(value,type,inspect) {
  const decoded = atob(value), arr = new Uint8Array(decoded.length)
  for (let i=0;i<decoded.length;i++) arr[i]=decoded.charCodeAt(i)
  if(inspect)inspect(arr)
  return URL.createObjectURL(new Blob([arr],{type}))
}
set('checksums','SHA-256 · TickCUA-training.zip\n'+data.kitSha+
  '\n\nSHA-256 · model.safetensors\n'+data.weightSha+
  '\n\nSHA-256 · TickCUA-checkpoints.zip\n'+data.tableKitSha+
  '\n\nSHA-256 · TickCUA-pairs.zip\n'+data.pairKitSha+
  '\n\nSHA-256 · TickCUA-replay.zip\n'+data.replayKitSha)
$('checksums').append('\n\nSHA-256 · TickCUA.pdf\n'+data.downloads.paper.sha256)
$('citeSave').href=URL.createObjectURL(new Blob([$('paperBib').textContent+'\n'],{type:'text/plain;charset=utf-8'}))
$('graph').src=$('graph2').src='data:image/svg+xml;base64,'+data.figure
$('saveGraph').href=unpack(data.figure,'image/svg+xml')
$('saveGraph').download='TickCUA-scale.svg'
for(const link of all('#paper .actions a[download]')){
  const asset=data.downloads[link.id||'paper']
  link.append(el('small','downloadSize',link.download+' · '+(asset.size/1e6).toFixed(2)+' MB'))
}
const ordinalWeights=Uint8Array.from(atob(data.ordinalB64),ch=>ch.charCodeAt(0))
delete data.ordinalB64
const fields=['name','size','runs','named','early','silent','wrong','late','untimed_single','untimed_both','single','both','all8','mean','p95']
const csv=['model,size_factor,fits,named_button_pct,early_pct,silent_pct,wrong_pct,late_correct_pct,untimed_single_pct,untimed_both_pct,single_pct,both_pct,all8_pct,mean_service_ms,p95_service_ms,panel,layouts_per_fit,pairs_per_fit,both_pct_seed17,both_pct_seed29,both_pct_seed41',
 ...[...data.evidence,...Object.values(data.confirmation)].map((d,i)=>{
   const original=i<data.evidence.length
   const row=fields.map(k=>k==='size'? d[k].replace(/[^0-9]/g,'') : k==='name'?JSON.stringify(d[k]) : d[k])
   return [...row,...(original?['Original',384,1536]:['Confirmation',512,2048]),
           ...(d.runs===3?d.by_seed:['','',''])].join(',')
 })]
$('saveTable').href=URL.createObjectURL(new Blob([csv.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
const criteria=all('#criteria button')
$('zoomChart').onclick=()=>{
  const expanded=$('chartView').classList.toggle('expanded')
  $('zoomChart').setAttribute('aria-pressed',String(expanded))
  $('chartHint').hidden=!expanded
  $('chartView').scrollLeft=0
  if(expanded)$('chartView').focus({preventScroll:true})
}
const modelInfo={
  motor:['We used action-only decoding with a 64-token cap and six action slices, retaining the full history in BF16. Timings apply to this serial Transformers replay. The released server uses a five-frame action window and an FP8 cache.',''],
  sky:['GUI session format with a running dialogue and the model’s action interface.',''],
  reflex:['Eight turns of history. It keeps four when rebuilding the context.',''],
  reflex5:['Eight turns of history. It keeps four when rebuilding the context.',''],
  long:['Same checkpoint as Reflex v5.0. A 40-turn window covers the full stream. Development selected zero extra wait bias.',''],
  molmoweb:['We ran the frozen MolmoWeb2-2B checkpoint in Transformers. We sent every image, including repeats. Only the current image was visible. Text history kept the initial goal and reply plus up to 30 more completed exchanges before the current call. Greedy decoding allowed 4,096 new tokens. A press or terminal answer stopped the trial. We executed no commands.',
    ''],
  uitars:['The desktop prompt allowed up to five recent images. It clicked on 3,052 first inputs and 20 second inputs.',''],
  small:['It selected row one on the first screen in all 3,072 runs. A dialogue adds each changed image and the previous answer. The previous wait is reused on repeats.',''],
  mid:['It chose row one immediately in 3,060 runs. After an initial wait, 11 chose row one and one chose row three. A dialogue adds each changed image and the previous answer. The previous wait is reused on repeats.',''],
  large:['Its only timely pair relied on a tie. In one order, the last locked image gave WAIT and row 6 the same score. The lower digit won. It made 1,905 of 1,924 early choices during an alert. Each turn shows the full prefix of distinct consecutive screens. The previous wait is reused on repeats.',''],
  smol:['We used the same instructions as Qwen. Each chat turn supplies one image (576-pixel edge, bicubic, 320 visual tokens). We did not use video sampling. Consecutive repeats reuse a wait.',''],
  acme:['We trained Acme’s public IMPALA network from scratch by behavior cloning (BC) on the same 256 lists and wait or row labels as Qwen. The 256-unit LSTM receives a command ID through its previous-action input on the first frame. Development chose 96 × 64 images and eight epochs. Repeated frames reuse the last wait. Each of 12 workers used one CPU thread.',
    ''],
  smol_fit:['Our rank-eight adapters update four attention projections in 30 text layers. Two, four and eight epochs solved 1, 4 and 4 development pairs out of 432. Single-run success broke the tie for four epochs (161 vs 153 out of 864).',''],
  adapt:['Initial two-epoch run. A rank-eight LoRA adapter learned wait and row actions on 256 layouts using the Qwen3-VL-2B dialogue. One fit scored 5.34%, motivating longer training.',''],
  selected:['Four epochs won on the development set with 407 of 432 pairs. We trained fresh rank-eight adapters on the same wait and row actions, then merged them into Qwen3-VL-2B for replay.',''],
  refits:['Three independent H100 fits with mixed BF16 vision training. Each reader stores one key per command.',''],
  desktop:['The primary model (seed 17). We enabled BF16 autocast for encoder training on an RTX 2080 Ti. Reader training and inference used FP32 on CPU. Each inference stream used one core.','']
}
let openModel=null
const scoreFields=['both','untimed_both','all8']
function explainRow(rec){
  const box=el('div','breakdown')
  const fmt=n=>n.toLocaleString('en-US')
  const pct=n=>(Math.round((n+1e-9)*100)/100).toFixed(2)+'%'
  const field=scoreFields[activeScore]
  const z=rec.locked, total=z.episodes
  const count=total/(field==='all8'?8:2)
  const hits=Math.round(rec[field]*count/100)
  const unit=field==='all8'?t(' layout tests',''):t(' pairs','')
  const label=field==='all8'?t('All 8 · 600 ms',''):criteria[activeScore].textContent
  const lead=el('p','criterionResult')
  lead.id='criterion-'+rec.key
  lead.dataset.metric=field
  lead.append(el('span',null,label),el('strong',null,fmt(hits)+' / '+fmt(count)+unit),
              el('span',null,pct(rec[field])))
  box.append(lead)
  const tip=el('p','',t(...modelInfo[rec.key]))
  if(rec.key==='refits'||rec.key==='desktop')tip.append(t(' Training labels cover alerts, positions, identity across views and actions.',''))
  else if(rec.named!==null||rec.key==='long')tip.append(t(' The goal describes the colors, event count, sort and button states. It withholds the job name.',''))
  else if(!['adapt','selected','smol_fit','acme'].includes(rec.key))tip.append(t(' The prompt requests a digit, 0 for wait and 1–7 for the row.',''))
  box.append(tip)
  if(rec.runs===3){
    const values=rec.by_seed.map(n=>n.toFixed(2)+'%').join(' · ')
    box.append(el('p','subdetail',t('Both within 600 ms · Seeds 17, 29, 41 · ','')+values))
  }
  const hardware=Object.entries(rec.devices||{}).map(([device,n])=>device.split(' ')[1]+' × '+fmt(n))
  if(hardware.length)box.append(el('p','subdetail',t('Runs by GPU model · ','')+hardware.join(' · ')))
  const info=el('dl','detailstats')
  const record=(en,kr,val)=>{
    const v=el('div')
    v.append(el('dt',null,t(en,kr)),el('dd',null,val))
    info.append(v)
  }
  const tally=n=>fmt(Math.round(n*total/100))+' · '+pct(n)
  record('Correct on time','',tally(rec.single))
  record('Early','',tally(rec.early))
  record('Wrong','',tally(rec.wrong))
  record('Correct late','',tally(rec.late))
  record('No click','',tally(rec.silent))
  record('P95', '',displayMs(rec.p95)+' ms')
  const early=fmt(z.early)+' / '+fmt(total)
  box.append(el('p','subdetail fixedClock',t(
    'The individual outcomes below always use a 600 ms deadline. Early choices account for '+early+' runs.',
    ''+early+'')),info)
  if(rec.key==='molmoweb'){
    box.append(el('p','subdetail',t(
      'All 32 correct row choices on enabled inputs arrived late. All 79,859 calls exceeded 100 ms. The 13,963 calls that reached the token cap accounted for 87.32% of total processing time. These measurements cover serial Transformers inference without server prefix reuse.',
      '')))
  }
  if(rec.namedCalls&&rec.key==='molmoweb'){
    const first=fmt(rec.namedCalls[0])
    box.append(el('p','subdetail',t(
      'On enabled screens with the requested name and verb, MolmoWeb2 hit '+first+' of 1,536 buttons on its first call. Up to four calls without a deadline yielded '+pct(rec.named)+'. A press or terminal answer ended the trial.',
      ''+first+''+pct(rec.named)+'')))
  }else if(rec.namedCalls){
    const first=fmt(rec.namedCalls[0]), added=rec.namedCalls.slice(1).reduce((a,b)=>a+b)
    const extra=t(added?' and '+fmt(added)+' more after waits':'',
      added?''+fmt(added)+'':'')
    box.append(el('p','subdetail',t('In a separate test the model received the target name and action on an enabled screen. It hit '+first+' of 1,536 buttons on the first call'+extra+'. Up to four calls yielded '+pct(rec.named)+'. Only a wait earned another call, with no deadline.',
    ''+first+extra+''+pct(rec.named)+'')))
  }
  if(z.early&&z.on_target!==undefined){
    const matches=fmt(z.on_target), guesses=fmt(z.on_target_before_cue)
    box.append(el('p','subdetail',t('Of the early choices, '+matches+' matched the target’s row on that screen. '+guesses+' of those matches preceded the target alert. All early choices fail.',
      ''+matches+''+guesses+'')))
  }
  return box
}
function installDetail(rec,row,name){
  const btn=el('button','detailbtn')
  btn.type='button'
  btn.append(el('span',null,name))
  const id='detail-'+rec.key
  const extra=el('tr','detailrow')
  const cell=el('td')
  cell.colSpan=7
  cell.append(explainRow(rec))
  extra.id=id
  extra.append(cell)
  extra.hidden=openModel!==rec.key
  btn.setAttribute('aria-expanded',String(!extra.hidden))
  btn.setAttribute('aria-controls',id)
  btn.setAttribute('aria-describedby','criterion-'+rec.key)
  btn.onclick=()=>{
    openModel=extra.hidden?rec.key:null
    for(const b of all('#scores .detailbtn')){
      const view=$(b.getAttribute('aria-controls'))
      view.hidden=view!==extra||!openModel
      b.setAttribute('aria-expanded',String(!view.hidden))
    }
    if(btn.getBoundingClientRect().top<0)btn.scrollIntoView({block:'nearest'})
  }
  row.cells[0].replaceChildren(btn)
  row.after(extra)
}

function updateConfirmation(selector){
  const pct=n=>n.toFixed(2)+'%'
  const fmt=n=>n.toLocaleString('en-US')
  const metric=activeScore===2?t('All 8',''):t('Both','')
  const region=$('confirmScores')
  set('confirmMetric',metric)
  region.replaceChildren()
  const stats=[]
  for(const key of ['qwen','tick']){
    const r=data.confirmation[key], tr=el('tr',key==='tick'?'ours':'')
    const model=key==='tick'?t('TickCUA (3 GPU fits)',''):t('Qwen3-VL-2B + LoRA (4 epochs)','')
    tr.dataset.key=key
    const th=el('th',null,model)
    th.scope='row'
    tr.append(th)
    for(const value of [r.size,pct(r[selector]),pct(r.early),pct(activeScore===1?r.untimed_single:r.single),displayMs(r.mean),displayMs(r.p95)])
      tr.append(el('td',null,value))
    region.append(tr)
    const n=r.runs*(activeScore===2?512:2048)
    stats.push(fmt(Math.round(n*r[selector]/100))+' / '+fmt(n))
  }
  const denom=activeScore===2?t('512 layouts × 3 fits',''):t('512 layouts × 4 commands × 3 fits','')
  set('confirmOutcome',criteria[activeScore].textContent+'  ·  '+denom+'  ·  Qwen '+stats[0]+'  ·  TickCUA '+stats[1])
  const w=data.wordCase
  if(!$('wordTrace').children.length){
    for(const [i,state] of [...w.alerts,w.enabled].entries()){
      const fig=el('figure')
      const img=el('img')
      img.width=576
      img.height=352
      img.src='data:image/png;base64,'+state.png
      fig.append(img,el('figcaption'))
      $('wordTrace').append(fig)
    }
  }
  ;[...w.alerts,w.enabled].forEach((state,i)=>{
    const fig=$('wordTrace').children[i]
    const desc=i<2?t('Row '+state.row+' · '+state.name+' · Done',state.row+''+state.name+' · Done'):
          t('Reports enabled · Rows 1 ↔ 3 and 2 ↔ 4','')
    const time=t('Tick ','')+state.tick
    const saved=t('Key · ','')+(state.key||t('Empty',''))
    fig.firstChild.alt=time+' · '+desc
    fig.lastChild.replaceChildren(el('b',null,time),el('div',null,desc),el('span',null,saved))
  })
}
let activeScore=0
function showScore(){
  const selector=scoreFields[activeScore]
  const intros=[
    t('A pair is one layout and command in both alert orders. The first choice must hit the right row within 600 ms of activation in each run. Single scores 3,072 runs per fit. Both scores 1,536 pairs.',
      ''),
    t('Credit correct rows even when answers arrive late. Keep the same inputs and decisions. Early choices still fail. Single scores 3,072 runs per fit. Both scores 1,536 pairs.',
      ''),
    t('Each of 384 layouts must pass all four commands in both orders, with a fresh 600 ms deadline per run. Single still scores 3,072 runs separately. All 8 is an exploratory measure.',
      '')
  ]
  const insights=[
    t('Four-epoch Qwen solved seven more pairs than TickCUA over 4,608 GPU tests (1,536 pairs × three fits). The primary TickCUA solved 1,504 of 1,536 pairs (97.92%) on one CPU core.',
      ''),
    t('OpenSkydive gets 536 individual rows right, but all arrive late. Those hits cover both orders on just 20 pairs.',
      ''),
    t('One wrong click costs the whole layout. Across three GPU fits, TickCUA succeeds on 1,105 of 1,152 layout tests and four-epoch Qwen on 1,082. Each fit sees the same 384 layouts.',
      '')
  ]
  $('graph').alt=t('A. On 384 original layouts with a 600 ms deadline, TickCUA scores 97.81% at 1× size and Qwen3-VL-2B with four-epoch LoRA scores 97.96% at 9,869×. On 512 new layouts the same models score 97.51% and 98.86%. Five TickCUA widths span 54.28% to 98.89%. Diamonds show ten frozen public checkpoints, including MolmoWeb2-2B. At 1,190×, SmolVLM2 scores 0% frozen (diamond) and 1.02% after four LoRA epochs (triangle). The plus marks Acme IMPALA trained by behavior cloning (31×, 0.02% of pairs). B. On-time single-history accuracy for Qwen rises from 78.42% at two epochs to 98.96% at four. Many frozen models act before activation. TickCUA and four-epoch Qwen each return over 98% correct individual choices on time.',
    '')
  $('criteria').setAttribute('aria-label',t('Success criterion',''))
  criteria.forEach((b,i)=>b.setAttribute('aria-pressed',String(activeScore===i)))
  set('scoring',intros[activeScore])
  set('insight',insights[activeScore])
  set('primaryMetric',activeScore===2?t('All 8',''):t('Both',''))
  updateConfirmation(selector)
  const body=$('scores')
  body.replaceChildren()
  const percent=v=>(Math.round((v+1e-9)*100)/100).toFixed(2)+'%'
  const names={
    long:t('Reflex-4B v5.0 (40 turns)',''),
    adapt:t('Qwen3-VL-2B + LoRA (2 epochs, initial)',''),
    selected:t('Qwen3-VL-2B + LoRA (4 epochs, selected)',''),
    acme:t('Acme IMPALA (BC, CPU)',''),
    desktop:t('TickCUA (demo, CPU)',''),
    smol_fit:t('SmolVLM2-256M + LoRA (4 epochs)',''),
    refits:t('TickCUA (3 GPU fits)','')
  }
  for(const rec of data.evidence){
    const row=el('tr',rec.key==='refits'||rec.key==='desktop'?'ours':'')
    row.dataset.key=rec.key
    const head=el('th','',names[rec.key]||rec.name)
    head.scope='row'
    row.append(head)
    const nums=[rec.size,percent(rec[selector]),percent(rec.early),percent(rec[activeScore===1?'untimed_single':'single']),displayMs(rec.mean),displayMs(rec.p95)]
    nums.forEach(v=>row.append(el('td','',v)))
    body.append(row)
    installDetail(rec,row,head.textContent)
  }
}
criteria.forEach((b,i)=>b.onclick=()=>{activeScore=i;showScore()})
showScore()

const fits=data.comparisonStudy
const fitControls=all('#fitControls button')
let fitIndex=0
function showFits(){
  fitControls.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(fitIndex===i)))
  const count=values=>fitIndex?values[fitIndex-1]:values.reduce((a,b)=>a+b,0)
  const n=fitIndex?1:fits.seeds.length
  const pct=(values,perFit)=>(100*count(values)/(n*perFit)).toFixed(2)+'%'
  const fmt=v=>v.toLocaleString('en-US')
  const tag=fitIndex?t('Seed ','')+fits.seeds[fitIndex-1]:t('Three fits','')
  set('fitUnit',tag+t(' · Alert timing '+fmt(n*880)+' pairs · Width '+fmt(n*1536)+' pairs and '+n*96+' live reports · 10 Hz, 600 ms deadline throughout',
    ''+fmt(n*880)+''+fmt(n*1536)+''+n*96+''))
  const table=(id,rows,highlight)=>{
    $(id).replaceChildren(...rows.map(([title,...values],i)=>{
      const tr=el('tr',i===highlight?'focusRow':'')
      const th=el('th',null,title)
      th.scope='row'
      tr.append(th,...values.map(v=>el('td',null,v)))
      return tr
    }))
  }
  const schedules=[t('Spaced',''),t('Adjacent',''),t('Sort twice','')]
  table('cadenceRows',fits.schedules.map((s,i)=>[schedules[i],s.index,pct(s.tick,880),pct(s.qwen,880)]),1)
  table('widthRows',fits.widths.map(w=>['×'+w.width,'×'+Number(w.size.toFixed(3)),
    pct(w.replay,1536),count(w.opened)+' / '+n*96]),2)
}
fitControls.forEach((button,i)=>button.onclick=()=>{fitIndex=i;showFits()})
showFits()

const studies=data.trainingStudy
const studyControls=all('#studyControls button')
let measure='both'
const asRate=n=>n.toFixed(2)+'%'
const studyRatio=pair=>pair.map(n=>n.toLocaleString('en-US')).join(' / ')
function showStudyPlot(){
  const description={
    both:['The first click hits the enabled target button in both alert orders. Each fit faces 1,536 pairs.',
      ''],
    event_recall:['The 384 lists each show four alerts. How many of these 1,536 alerts did the encoder locate and classify correctly?',
      ''],
    resorted_key:['Given the alert row, how often does its visual key find the same job after sorting? Each fit gets one lookup per alert, four on each of 384 lists (1,536 total).',
      ''],
    removed_clicks:['We removed the target at activation. Any click fails. Lower is better. This control covers only the two recipes below, with 3,072 trials per fit.',
      ''],
    wrong:['Wrong clicks on enabled screens as a share of 3,072 runs. Lower is better.',
      '']
  }
  const labels={none:['No key loss',''],across:['Across sort',''],
    within:['Same view',''],still:['Stills only','']}
  $('studyControls').setAttribute('aria-label',t('Replay measure',''))
  studyControls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.measure===measure)))
  set('studyDefinition',t(...description[measure]))
  set('studyNote',t(
    'Untimed replay, mean ± SD (%) over ten fits per row. The encoder used 1,280 updates of 32 images each. The demo used 16 images per update. ',
    '')+
    (measure==='removed_clicks'?t(
      'Only Same view trained the reader with job identities linked across screens. ',
      ''):t(
      'The first three conditions trained the reader with job identities linked across screens. ',
      ''))+
    t('Stills only trained both encoder and reader on individual images.',
      ''))
  const bars=$('studyBars')
  bars.replaceChildren()
  for(const [key,metrics] of Object.entries(studies.arms)){
    if(!metrics[measure])continue
    const [pct,sd]=metrics[measure]
    const row=el('div','studyRow')
    row.setAttribute('role','listitem')
    row.dataset.arm=key
    const track=el('span','studyTrack')
    track.setAttribute('aria-hidden','true')
    const fill=el('span')
    fill.style.width=pct+'%'
    track.append(fill)
    row.append(el('span',null,t(...labels[key])),track,el('strong',null,pct.toFixed(2)+' ± '+sd.toFixed(2)+'%'))
    bars.append(row)
  }
}
const dlPanels=Object.values(JSON.parse($('deadlineExplorer').dataset.reports))
const dlPresets=all('#deadlineExplorer [data-ms]')
const dlBars=all('#dlMeters i')
function showDeadlines(){
  const budget=Number($('dlMs').value)
  const scores=Object.values(dlPanels[Number($('dlStudy').value)]).map((xs,i)=>{
    const open=xs.map(x=>x>=0&&x<=budget)
    const n=open.filter(Boolean).length
    let pairs=0
    for(let k=0;k<open.length;k+=2)if(open[k]&&open[k+1])pairs++
    set('dlN'+i,n+'/384')
    set('dlP'+i,pairs+'/192')
    dlBars[i].style.width=(n/384*100)+'%'
    return {n,pairs}
  })
  for(const b of dlPresets)b.setAttribute('aria-pressed',Number(b.dataset.ms)===budget?'true':'false')
  const time=budget+' ms'
  $('dlMs').setAttribute('aria-valuetext',time)
  set('dlTime',time)
  const a=scores[0],b=scores[1], gap=a.n-b.n
  const msg=gap===0
    ?t('Both policies opened '+a.n+' reports by '+time+'.',time+''+a.n+'')
    :t((gap>0?'TickCUA':'Qwen')+' opened '+Math.abs(gap)+' more '+(Math.abs(gap)===1?'report':'reports')+' by '+time+'.',
        time+''+(gap>0?'':'')+' '+Math.abs(gap)+'')
  set('dlMessage', (budget===600 ? t('Study deadline · ','') : t('Exploratory cutoff · ',''))+msg)
  $('dlMeters').setAttribute('aria-label',t('Reports and successful pairs at ','')+time)
}
$('dlMs').addEventListener('input',showDeadlines)
$('dlStudy').addEventListener('change',showDeadlines)
for(const b of dlPresets)b.onclick=()=>{
  $('dlMs').value=b.dataset.ms
  showDeadlines()
}

function showStudies(){
  showDeadlines()
  showStudyPlot()
  const [primary,disabled]=studies.reference.map(asRate)
  const [gain,across,still]=studies.contrasts
  const interval=delta=>delta.slice(1).map(v=>v.toFixed(2).replace('-','−')).join(', ')
  const [withinRemoved,stillRemoved]=studies.removed.map(asRate)
  const live=studies.live
  set('stillCount',studyRatio(live.both))
  set('stillLive',t(
    'In a separate 10 Hz Chromium test, three Stills only fits saw 48 fresh layouts in both orders at four capture offsets. With 200 ms alerts they solved 98.61% of pairs, opening '+studyRatio(live.single)+' reports within 600 ms. All eight misses were silent. When another job replaced the target, they clicked in error on '+studyRatio(live.replaced)+' trials. In a separate 200 ms test the demo checkpoint (5fa6072) solved 192/192 pairs.',
    ''+studyRatio(live.single)+''+studyRatio(live.replaced)+''))
  set('stillReference',t(
    'The demo learns each job’s key by matching its identity across two views. The original recipe uses 16 images per update. Ten fits averaged '+primary+' on pairs. At 16 images per update, removing the key loss also removed the training signal for the key projection and dropped the score to '+disabled+'. We doubled the batch size to study how to train that projection and kept all recipes at 1,280 encoder updates.',
    ''+primary+''+disabled+''))
  set('stillDifferences',t(
    'Same view gained '+gain[0].toFixed(2)+' percentage points over No key loss ['+interval(gain)+']. Across sort minus Same view was '+across[0].toFixed(2).replace('-','−')+' percentage points ['+interval(across)+']. Brackets give 95% confidence intervals in percentage points, resampling paired seeds on fixed layouts.',
    ''+gain[0].toFixed(2)+''+interval(gain)+''+across[0].toFixed(2).replace('-','−')+''+interval(across)+''))
  set('stillRemoval',t(
    'Stills only minus Same view was '+still[0].toFixed(2).replace('-','−')+' percentage points on pairs ['+interval(still)+']. On 3,072 removal trials per fit, false click rates were '+withinRemoved+' for Same view and '+stillRemoved+' for Stills only. In the live test, the latter waited on all 288 trials with missing alerts and all 288 with locked buttons.',
    ''+still[0].toFixed(2).replace('-','−')+''+interval(still)+''+withinRemoved+''+stillRemoved+''))
  const table=$('precisionRows')
  table.replaceChildren()
  for(const [bits,bytes,fixed,refit,sd,removed,records,width] of studies.precision){
    const row=el('tr')
    row.dataset.bits=bits
    const header=el('th',null,bits===32?'FP32':bits)
    header.scope='row'
    row.append(header)
    for(const value of [records.toLocaleString('en-US'),width,bytes.toFixed(2),asRate(fixed),refit.toFixed(2)+' ± '+sd.toFixed(2)+'%',asRate(removed)])
      row.append(el('td',null,value))
    table.append(row)
  }
  const delta=(studies.precision.at(-1)[3]-studies.precision[2][3]).toFixed(2)
  set('precisionFinding',t(
    'At four bits the mean bytes per input, including headers, are about one sixth of the FP32 mean. After refitting, paired success falls by '+delta+' percentage points using unrounded scores.',
    ''+delta+''))
}
const precisionPane=$('precision').querySelector('.scroll')
function showPrecisionHint(){
  const pan=precisionPane.clientWidth>0&&precisionPane.scrollWidth>precisionPane.clientWidth+1
  $('precisionHint').hidden=!pan
  if(pan){
    precisionPane.tabIndex=0
    precisionPane.setAttribute('aria-describedby','precisionHint')
  }else{
    precisionPane.removeAttribute('tabindex')
    precisionPane.removeAttribute('aria-describedby')
  }
}
$('precision').addEventListener('toggle',showPrecisionHint)
window.addEventListener('resize',showPrecisionHint)
if(typeof ResizeObserver==='function'){
  const precisionObserver=new ResizeObserver(showPrecisionHint)
  precisionObserver.observe(precisionPane)
  precisionObserver.observe(precisionPane.querySelector('table'))
}
studyControls.forEach(b=>b.onclick=()=>{measure=b.dataset.measure;showStudyPlot()})
showStudies()

const filmKR = [
  ['',''],
  ['',''],
  ['',''],
  ['',''],
  ['',''],
  ['','']
]
const filmEN=[
  'Both runs first show a failure at 0.510 s. After sorting, each click opens the right report. The + times measure activation to click.',
  'Rules engine fails first at 0.510 s in the input. After activation, the screen arrives in 99.0 ms. The click follows 8.8 ms later. Both the click and the report opening were logged at 107.8 ms after activation.',
  'Migration test fails first at 0.510 s in the input. The click lands 108.4 ms after activation and the report opens at 108.5 ms.',
  'In this 5 Hz trial both 100 ms failure alerts fell between samples. The model saw only the two passes and failed by making no click before the deadline.',
  'Six local pytest tests run in a toy checkout suite. The first failure appears at 0.422 s. The click opens the receipt-code assertion report after sorting.',
  'The first capture was scheduled at +49.4 ms at 10 Hz and +246.8 ms at 2 Hz. Task-specific TickCUA made all five presses in order at 10 Hz. At 2 Hz it caught just two of five flashes, red at 753 ms and blue at 1,253 ms. The blue frame prompted a click on the remembered red button. The model cleared its key and could not store blue on that same step. The browser received the red click at 1,263 ms. Blue went dark before the next observation.'
]
// First decoded RGB time in milliseconds for each visible alert, from media/provenance.json.
const filmAlerts={
  A:[[209,"Clean install",false],[510,"Rules engine",true],[709,"Migration test",true],[1010,"Route coverage",false]],
  B:[[209,"Route coverage",false],[510,"Migration test",true],[724,"Rules engine",true],[1008,"Clean install",false]],
  C:[[210,"Clean install",false],[1010,"Route coverage",false]],
  D:[[422,"Receipt code",true],[811,"Shipping zone",true],[1110,"Tax precision",true],[1511,"Cart quantity",false],[1824,"Currency label",false],[2222,"Coupon total",false]]
}
function simonTranscript(transcript,tracks){
  const colors=t(['Neutral','Blue','Red','Green','Yellow'],['','','','',''])
  transcript.append(el('p',null,t(
    'The top bars show when the page lit each button. The lower “Captures” ticks mark RGB ready. The host requested a screenshot, received the PNG, then decoded and hashed it before marking the tick. The times below are browser clicks measured from trial start.',
    '')))
  for(const track of tracks){
    const list=el('ol')
    const label=track.hz+' Hz · '+t('Capture offset +','')+track.offset.toFixed(1)+' ms'
    transcript.append(el('b',null,label))
    for(const [when,bid] of track.clicks){
      const item=el('li')
      item.append(el('span',null,(when/1000).toFixed(3)+' s'),el('span',null,colors[bid]),el('span',null,t('Click','')))
      list.append(item)
    }
    transcript.append(list)
  }
  transcript.append(el('p',null,t(
    'The first 3.5 seconds play at half speed. The remaining wait plays at 8×. Each panel holds the last input until a new one arrives.',
    '')))
}
function renderTranscript(){
  const transcript=$('filmTranscript')
  const tracks=[['A','B'],['A'],['B'],['C'],['D']][clip]
  transcript.replaceChildren()
  const simon=data.clips[clip].id==='05-simon-says'
  $('simonFindings').hidden=!simon
  $('transcript').hidden=!simon&&!tracks
  set('transcriptTitle',simon?t('Button order and click times',''):
    t('Read the alerts and original timing',''))
  if(simon)return simonTranscript(transcript,data.clips[clip].tracks)
  if(!tracks)return
  const slow=clip<3?'¼×':clip===3?'⅓×':'½×'
  transcript.append(el('p',null,t(
    'Times start at trial onset and mark the first RGB input showing each alert. The film plays at 1× and repeats at '+slow+'. Each image stays until the next sample. Overlays show events and clicks from the logs.',
    ''+slow+'')))
  for(const track of tracks){
    const list=el('ol')
    if(tracks.length>1)transcript.append(el('b',null,t('Order ','')+track))
    for(const [time,name,failed] of filmAlerts[track]){
      const item=el('li')
      item.append(el('span',null,(time/1000).toFixed(3)+' s'),el('span',null,name),el('span',null,
        failed?t('Failed',''):t('Passed','')))
      list.append(item)
    }
    transcript.append(list)
    if(track==='C')transcript.append(el('p',null,t('Displayed intervals in ms, from the page log. Pass 189.6–289.9 · Fail 429.8–529.6 · Fail 670.0–769.6 · Pass 909.8–1,009.6. The times above refer to RGB receipt, which follows capture.','')))
    const times={A:'1,309.7 → 1,408.7 → 1,417.5',B:'1,309.9 → 1,409.6 → 1,418.3',D:'2,656.2 → 2,710.4 → 2,718.2'}
    if(times[track])transcript.append(el('p',null,t('Unlock → first enabled RGB → browser click (ms) · ','')+times[track]))
  }
  if(clip<3)transcript.append(el('p',null,t(
    'The 15th input is identical in both orders. Reports open in row 1 for A and row 4 for B. The paired film and the A and B tabs show the same two trials.',
    '')))
  if(clip===4)transcript.append(el('p',null,t(
    'The local dashboard displays real pytest results in a fixed-column list. It clicks 62.0 ms after activation. The receipt-code report opens at 62.3 ms. The final report image comes from after the click, outside the model inputs.',
    '')))
}
const movie = $('film')
const tabs = all('#clips button')
let clip = 0
function describeFilm(){
  const c = data.clips[clip]
  renderTranscript()
  tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===clip)))
  set('filmTitle',t(c.title,filmKR[clip]?.[0]||c.title))
  set('filmCaption',t(filmEN[clip]||c.caption,filmKR[clip]?.[1]||c.caption))
  const notes=$('filmNotes')
  notes.replaceChildren()
  if(clip<=2){
    const labels=[
      ['A','Rules engine','4','1','107.8'],
      ['B','Migration test','1','4','108.4']
    ]
    labels.forEach(([letter,job,from,to,delay],i)=>{
      if(clip && clip!==i+1)return
      const line=el('div')
      line.append(el('b',null,letter+' · '+job),el('span',null,t('Row '+from+' → '+to+' after sort',from+''+to+'')),
        el('span',null,'+'+delay+' ms'))
      notes.append(line)
    })
  }
  if(clip<=2){
    const proof=el('details','inputHash')
    const sig='2c1c5eafbd3bd1129a38cb98a3c266af705509df2a632f91fd1db15257b7d99f'
    proof.append(el('summary',null,t('Compare the identical 15th inputs','')),
        el('p',null,t('SHA-256 of the first enabled RGB frame in A and B, before video encoding or overlays (576 × 352, tick 14).','')))
    for(const a of ['A','B'])proof.append(el('code',null,a+' · '+sig))
    notes.append(proof)
  }
  if(clip===3)notes.append(el('p',null,t('Sampling began at trial onset and repeated every 200 ms. A different offset can reveal other alerts.',
    '')))
  if(c.id==='05-simon-says')notes.append(el('p',null,t('250 ms per flash · Red → Blue → Green → Yellow → Green',
    '')),
    el('p',null,t('“Captures” ticks mark RGB ready after decoding and hashing each screenshot.',
      '')))
  const origin=clip<4?t('Reconstructed from later captures with identical input RGB hashes. Original timing and clicks.',
    ''):
    t(c.source,clip===4?'':'')
  const caseLabel=clip<5?(clip===0?t('Selected pair · 5fa6072 · Both passed. ',''):clip===3?t('Selected trial · 5fa6072 · Failed. ',''):t('Selected trial · 5fa6072 · Passed. ','')):
    t('Simon Says fit · Seed 17 · First held-out five-flash case using all four colors. ','')
  set('filmMeta',caseLabel+origin+' · '+t('Input ','')+
      (ko?c.observations.replace('frames',''):c.observations)+' · '+t('Edited playback ','')+c.duration_s.toFixed(1)+' s')
  movie.setAttribute('aria-label',$('filmTitle').textContent)
  $('clips').setAttribute('aria-label',t('Choose a film',''))
}
function playFilm(n,play){
  const c=data.clips[n]
  clip=n
  movie.pause()
  $('videoUnavailable').hidden=true
  $('saveFilm').href=c.url
  $('saveFilm').download=c.file
  $('outcomePreview').hidden=n===5
  movie.poster=c.preview
  movie.muted=true
  movie.src=c.url
  describeFilm()
  updateMovie()
  if(play) movie.play().catch(()=>{})
}
tabs.forEach((b,i)=>b.onclick=()=>playFilm(i,true))
$('simonWatch').onclick=()=>{
  const index=tabs.indexOf($('simonTab'))
  $('filmPlay').focus({preventScroll:true})
  document.querySelector('.cinema').scrollIntoView({block:'start',behavior:'instant'})
  playFilm(index,true)
}
for(const event of ['playing','seeking','error'])movie.addEventListener(event,()=>{$('outcomePreview').hidden=true})
movie.onerror=()=>{$('videoUnavailable').hidden=false}
movie.controls=false
$('filmbar').hidden=false
const clockFilm=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
function updateMovie(){
  const length=movie.duration||data.clips[clip].duration_s
  const current=movie.currentTime||0
  const seek=$('filmPosition')
  seek.max=length
  seek.value=current
  seek.setAttribute('aria-label',t('Film position',''))
  seek.setAttribute('aria-valuetext',clockFilm(current)+' / '+clockFilm(length))
  set('filmTime',clockFilm(current)+' / '+clockFilm(length))
  $('filmPlay').setAttribute('aria-label',movie.paused?t('Play video',''):t('Pause video',''))
  $('filmbar').classList.toggle('playing',!movie.paused)
  $('filmFull').setAttribute('aria-label',document.fullscreenElement?t('Exit full screen',''):t('Full screen',''))
}
for (const key of ['timeupdate','loadedmetadata','play','pause','seeked','durationchange'])movie.addEventListener(key,updateMovie)
$('filmPlay').onclick=movie.onclick=()=>movie.paused?movie.play().catch(()=>{}):movie.pause()
$('filmPosition').oninput=e=>{if(Number.isFinite(movie.duration))movie.currentTime=Number(e.target.value)}
$('filmFull').hidden=!document.fullscreenEnabled&&!movie.webkitEnterFullscreen
$('filmFull').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled)await $('player').requestFullscreen()
    else movie.webkitEnterFullscreen()
  }catch{ $('filmFull').hidden=true }
}
document.addEventListener('fullscreenchange',updateMovie)
updateMovie()

playFilm(0,!matchMedia('(prefers-reduced-motion: reduce)').matches)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([row])=>{if(!row.isIntersecting) movie.pause()}).observe(movie)
}
const ids=['scene','query','rate','dwell','speed']
const stage=$('pair')
// On narrow screens the second canvas is below the fold. Echo both completed
// observations beside the step control, without looking ahead to the next frame.
const pairReadout=el('div','pairReadout'), pairStamp=el('span')
pairReadout.setAttribute('role','group')
pairReadout.append(pairStamp)
stage.before(pairReadout)
const memoryGuide=el('p')
memoryGuide.id='memoryGuide'
stage.after(memoryGuide)
stage.setAttribute('aria-describedby','memoryGuide')
const panels=[0,1].map(i=>{
  const brief=el('span')
  pairReadout.append(el('b',null,i?'B':'A'),brief)
  const root=el('article','panel'), top=el('div','cardtop'), title=el('strong')
  const order=el('span')
  title.append(el('span','tag',i?'B':'A'),order)
  const action=el('code')
  top.append(title,action)
  const canvas=el('canvas','screen')
  canvas.width=576
  canvas.height=352
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const mem=el('canvas','mem')
  mem.width=256
  mem.height=34
  const memctx=mem.getContext('2d',{alpha:false})
  const info=el('div','readback'),holder=el('div','savedText'),box=el('div','cropbox')
  const empty=el('span','empty','—'),label=el('small'),total=el('span','size'),result=el('div','verdict')
  const saved=el('strong','savedJob')
  holder.setAttribute('role','status')
  holder.setAttribute('aria-atomic','true')
  holder.append(el('span','sr',i?'B · ':'A · '),label,saved)
  box.setAttribute('aria-hidden','true')
  box.append(mem,empty)
  info.append(holder,box,total)
  root.append(top,canvas,info,result)
  stage.append(root)
  return {canvas,ctx,mem,memctx,empty,label,saved,total,result,order,action,brief}
})
data.labels.forEach((u,i)=>{
  const op=el('option',null,u.repo+' · '+u.n)
  op.value=String(i)
  $('scene').append(op)
})
function imageOf(raw) {
  return new Promise((resolve,reject)=>{
    const im=new Image()
    im.onload=()=>resolve(im)
    im.onerror=reject
    im.src='data:image/webp;base64,'+raw
  })
}
let demoActorURL, refreshPace=()=>{}, worker, screens, modelReady=false, broken=false, sid=0, running=false, waiting=false
let once=false, finish=false, timer, tick=0, current=0, schedule, alertHistory=[], states=[]
const letters=['A','B']
const cfg=() => data.labels[+$('scene').value]
const available=() => !!(screens && modelReady && !broken)
const ms = n => (n/1000).toFixed(1)+' s'
function plan(){
  const dwell=parseInt($('dwell').value,10), step=1000/(+$('rate').value)
  const first=300, interval=dwell+200, sort=first+4*interval-100
  const release=sort+300, deadline=release+600
  const samples=[]
  for(let tm=0;tm<=deadline;tm+=step){
    const diff=tm-first, j=Math.floor(diff/interval)
    const pulse=j>=0 && j<4 && (diff%interval)<dwell
    const normal=tm>=release?6:tm>=sort?5:0
    samples.push({tm,views:pulse?[1+j,4-j]:[normal,normal]})
  }
  const windows=Array.from({length:4},(_,j)=>{
    const a=first+j*interval,b=a+dwell
    return {a,b,seen:samples.some(s=>s.tm>=a && s.tm<b)}
  })
  return {samples,step,release,deadline,windows}
}
function buttons(){
  const ok=available()
  $('run').disabled=!ok
  $('step').disabled=!ok||running||waiting||finish
  $('reset').disabled=!ok
  set('runlabel',running?t('Pause',''):finish?t('Run again',''):tick||waiting?t('Resume',''):t('Run both',''))
  set('playicon',running?'Ⅱ':'▶')
  refreshPace()
}
function target(i){
  const u=cfg(), [rank,kind]=$('query').value.split(' ')
  const pulses=i?u.pulses.slice().reverse():u.pulses
  const events=pulses.filter(p=>p.result===kind)
  const job=events[rank==='first'?0:events.length-1].job
  const j=u.order.indexOf(job)
  return {name:u.names[job],x:u.x,y:u.head+(j+.5)*u.step,w:u.w,h:u.h}
}
function score(i) {
  const s=states[i], p=target(i)
  const ok=s.at>=schedule.release && s.at<=schedule.deadline && s.click &&
    Math.abs(s.click[0]-p.x)<=p.w/2 && Math.abs(s.click[1]-p.y)<=p.h/2
  const r=panels[i].result
  r.className='verdict '+(ok?'good':'bad')
  const stamp=ms(s.at??schedule.samples.at(-1).tm)
  const decision=!s.click?t('No click · last sample ','')+stamp:
    (s.at<schedule.release?t('Early',''):t('Wrong',''))+' · '+stamp
  r.textContent=ok?'✓ '+p.name+' · '+t('On time (simulated)','')+' · '+stamp:
    decision+t(' · target ','')+p.name+t(' · simulated time','')
}
// The worker has already processed this RGB frame. Resolve only the position
// of its actual write, using the row order at write time, never the target.
function savedName(row,view){
  if(!row||!Number.isFinite(row.y)||!Number.isFinite(row.x))return null
  const u=cfg()
  const index=Math.floor((row.y-u.head)/u.step)
  if(index<0||index>=u.n)return null
  const center=u.head+(index+.5)*u.step
  if(Math.abs(row.y-center)>u.h/2||Math.abs(row.x-u.x)>u.w/2)return null
  return u.names[view>=5?u.order[index]:index]??null
}
function panelText(){
  pairReadout.setAttribute('aria-label',t('Last processed sample',''))
  pairStamp.textContent=$('timer').textContent
  const title=t(['Original order','Reverse order'],['',''])
  panels.forEach((p,i)=>{
    const s=states[i]
    p.order.textContent=title[i]
    p.canvas.setAttribute('aria-label',title[i]+' · '+cfg().repo)
    const label=t('Saved job','')
    const saved=s.filled?(s.name??t('Unidentified row','')):t('No key','')
    if(p.label.textContent!==label)p.label.textContent=label
    if(p.saved.textContent!==saved){
      p.saved.lang=s.name?'en':document.documentElement.lang
      p.saved.textContent=saved
      p.saved.classList.toggle('muted',!s.name)
    }
    p.mem.hidden=!s.preview
    p.empty.hidden=s.preview
    p.action.className=s.click?'active':''
    p.action.textContent=s.click?t('CLICK ','')+s.click.join(', '):finish?t('NO CLICK',''):t('WAIT','')
    p.action.setAttribute('aria-label',s.click?t('Click ','')+s.click.join(', '):finish?t('No click',''):t('Wait',''))
    p.total.textContent=t('Input packets (total) · RGB excluded ','')+s.bytes.toLocaleString('en-US')+' B'
    if(finish) score(i)
    else{
      p.result.className='verdict'
      p.result.textContent=s.click?t('Click suggested',''):
        s.written!=null?t('Key saved at ','')+ms(s.written):
        t('Waiting for a matching alert','')
    }
    const view=tick?schedule.samples[tick-1].views[i]:0
    p.brief.className=''
    if(finish||s.click){
      const hit=p.result.classList.contains('good')
      p.brief.textContent=p.action.textContent+(finish?(hit?t(' · Correct',''):t(' · Miss','')):'')
      if(finish)p.brief.className=hit?'passAlert':'failAlert'
    }else if(!tick)p.brief.textContent=t('No sample yet','')
    else if(view>=1&&view<=4)labelAlert({cell:p.brief,view})
    else p.brief.textContent=view===5?t('Sorted · locked',''):
      view===6?t('Enabled · waiting',''):t('No alert','')
  })
}
function textUI(){
  memoryGuide.textContent=t(
    'After inference, the demo uses layout labels to name the saved row and each visible alert. The model gets only the command and RGB pixels.',
    '')
  const [rank,kind]=$('query').value.split(' ')
  set('goal',t('Open the report for the '+rank+' job that '+kind+'.',
    (rank==='first'?'':'')+(kind==='failed'?'':'')+''))
  let status
  if(broken)status=t('Local inference is unavailable. Use a current browser with WebAssembly enabled.','')
  else if(!available())status=t('Loading the model on your device…','')
  else if(finish)status=t('Finished. Compare the targets on the identical final screen.','')
  else if(running)status=t('Processing one sampled frame at a time.','')
  else if(tick||waiting)status=t('Paused. Resume or inspect the next sample.','')
  else status=t('Model ready · simulated clock · no system clicks','')
  if(finish&&states.some(s=>!s.click))status=t('The last sample has passed. A run with no click fails.','')
  const start=ms(schedule.release), end=ms(schedule.deadline), last=ms(schedule.samples.at(-1).tm)
  const samples=$('rate').value+' Hz · '+parseInt($('dwell').value,10)+t(' ms alerts','')
  const timing=t('Activation ','')+start+t(' · Deadline ','')+end+t(' · Last possible sample ','')+last
  set('endtime',t('Deadline ','')+end)
  set('stateMsg',status)
  set('clockinfo',samples+' · '+timing)
  set('traceWindows',t('Alert intervals in ms (end excluded) · ','')+schedule.windows.map(({a,b,seen})=>a+'–'+b+' '+(seen?t('sampled',''):t('between samples',''))).join(' · '))
  const command=$('query').selectedOptions[0].textContent
  set('traceMeta',cfg().repo+' · '+command+' · '+t('First sample ','')+ms(0)+' · '+$('clockinfo').textContent)
  panelText()
  buttons()
}
function reset(){
  clearTimeout(timer)
  sid++
  waiting=running=once=finish=false
  current=tick=0
  alertHistory=[]
  $('log').replaceChildren()
  schedule=plan()
  states=panels.map(p=>{
    if(screens)p.ctx.drawImage(screens[+$('scene').value][0],0,0)
    return {click:null,at:null,bytes:0,filled:false,written:null,name:null,preview:false}
  })
  $('bar').max=schedule.deadline
  $('bar').value=0
  set('timer',ms(0))
  
  if(available()) worker.postMessage({sid,query:$('query').value})
  textUI()
}
function paint(p,r){
  const c=p.ctx
  if (r.write!=null) {
    const row=r.rows[r.write]
    if(row){
      const y=Math.max(0,Math.min(318,Math.round(row.y-17)))
      p.memctx.drawImage(p.canvas,0,y,256,34,0,0,256,34)
      c.save()
      c.strokeStyle='#06b89f'
      c.lineWidth=3
      c.strokeRect(4,y,562,34)
      c.restore()
    }
  }
  if(r.click){
    const [x,y]=r.click
    c.save()
    c.translate(x,y)
    c.beginPath()
    c.arc(0,0,19,0,Math.PI*2)
    c.lineWidth=6
    c.strokeStyle='white'
    c.stroke()
    c.lineWidth=3.3
    c.strokeStyle='#dc5224'
    c.stroke()
    c.beginPath()
    c.moveTo(0,0)
    c.lineTo(4,25)
    c.lineTo(10,18)
    c.lineTo(16,30)
    c.lineTo(21,27)
    c.lineTo(15,15)
    c.lineTo(25,15)
    c.closePath()
    c.fillStyle='#132e3a'
    c.lineWidth=1.7
    c.strokeStyle='white'
    c.fill()
    c.stroke()
    c.restore()
  }
}
function labelAlert({cell,view,waitCell}){
  if(waitCell)waitCell.textContent=t('WAIT','')
  const u=cfg()
  const pulse=view>=1&&view<=4?u.pulses[view-1]:null
  if(!pulse){
    cell.textContent='–'
    cell.setAttribute('aria-label',t('No alert',''))
    return
  }
  const failed=pulse.result==='failed'
  const event=failed?t('Failed',''):t('Passed','')
  cell.textContent=u.names[pulse.job]+' · '+event
  cell.className=failed?'failAlert':'passAlert'
}
function addTrace(tm,i,r,view) {
  const tr=el('tr')
  const entries=[ms(tm),letters[i],'',r.bytes+' B',r.height+' px',(r.ms<0.1?'<0.1':r.ms.toFixed(1))+' ms',
     r.write!=null?'✓':'–',r.click?r.click.join(', '):'']
  for(const s of entries)tr.append(el('td',null,s))
  const alert={cell:tr.cells[2],view,waitCell:r.click?null:tr.cells[7]}
  labelAlert(alert)
  alertHistory.push(alert)
  $('log').append(tr)
}
let sentAt=0
function next(){
  if(!available() || waiting || finish || (!once&&!running))return
  sentAt=performance.now()
  const item=schedule.samples[tick], images=screens[+$('scene').value]
  current=item.tm
  const frames=panels.map((p,i)=>{
    if(states[i].click)return null
    p.ctx.drawImage(images[item.views[i]],0,0)
    return p.ctx.getImageData(0,0,576,352).data
  })
  waiting=true
  buttons()
  worker.postMessage({sid,frames},frames.filter(Boolean).map(f=>f.buffer))
}
function stopErr(){
  clearTimeout(timer)
  broken=true
  running=waiting=false
  textUI()
}
function respond({data:msg}){
  if(msg.error){stopErr();return}
  if(msg.ready){
    modelReady=true
    set('digest','model.safetensors · SHA-256 · '+msg.sha)
    reset()
    return
  }
  if(msg.sid!==sid||msg.reset)return
  waiting=once=false
  for(let i=0;i<2;i++){
    const r=msg.results[i]
    if(!r)continue
    const s=states[i], view=schedule.samples[tick].views[i]
    if(r.write!=null){
      const row=r.rows[r.write]
      s.written=current
      s.name=savedName(row,view)
      s.preview=!!row
    }
    s.filled=r.filled
    if(!s.filled){s.name=null;s.written=null;s.preview=false}
    s.bytes+=r.bytes
    if(r.click){s.click=r.click;s.at=current}
    paint(panels[i],r)
    addTrace(current,i,r,view)
  }
  tick++
  $('bar').value=current
  set('timer',ms(current))
  if(tick>=schedule.samples.length || states.every(s=>s.click)){
    finish=true
    running=false
  }
  if(running){
    const delay=schedule.step/(+$('speed').value)-(performance.now()-sentAt)
    timer=setTimeout(next,Math.max(0,delay))
    panelText()
    buttons()
  } else textUI()
}
function startPause(){
  if(running){running=false;clearTimeout(timer);textUI();return}
  if(finish)reset()
  movie.pause()
  running=true
  textUI()
  next()
}
$('run').onclick=startPause
$('step').onclick=()=>{movie.pause(); once=true;next()}
$('reset').onclick=reset
$('preset').onclick=()=>{
  $('scene').value='0'
  $('rate').value='5'
  $('query').value='first failed'
  $('dwell').selectedIndex=0
  reset()
  if(available())startPause()
}
for(const id of ids)$(id).onchange=()=>{if(id!=='speed')reset()}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && running)startPause()
})
const description=document.querySelector('meta[name="description"]')
const enMeta=description.content
const enTitle=document.title
// Keep each shell command on one line and offer keyboard panning on narrow screens.
const codePanes=all('#recipe pre').map(pre=>{
  const hint=el('span','codeHint')
  hint.id=pre.querySelector('code').id+'-hint'
  hint.hidden=true
  pre.after(hint)
  return {pre,hint}
})
function showCodeHints(){
  for(const {pre,hint} of codePanes){
    const pan=pre.clientWidth>0&&pre.scrollWidth>pre.clientWidth+1
    hint.hidden=!pan
    hint.textContent=t('↔ Swipe or use arrow keys to read the full command.',
      '')
    if(pan){
      pre.tabIndex=0
      pre.setAttribute('role','region')
      pre.setAttribute('aria-describedby',hint.id)
      pre.setAttribute('aria-label',t('Shell commands',''))
    }else{
      for(const key of ['tabindex','role','aria-describedby','aria-label'])pre.removeAttribute(key)
    }
  }
}
$('recipe').addEventListener('toggle',showCodeHints)
window.addEventListener('resize',showCodeHints)
if(typeof ResizeObserver==='function'){
  const codeObserver=new ResizeObserver(showCodeHints)
  codePanes.forEach(({pre})=>codeObserver.observe(pre))
}
function copyCommand(button,source,status){
  $(button).onclick=async()=>{
    const code=$(source)
    try{
      await navigator.clipboard.writeText(code.textContent)
      set(status,t('Copied',''))
    }catch(_){
      const range=document.createRange()
      range.selectNodeContents(code)
      const selection=getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      let copied=false
      try{copied=document.execCommand('copy')}catch(_){}
      set(status,copied?t('Copied',''):t('Selected. Use Copy.',''))
      if(copied)selection.removeAllRanges()
    }
  }
}
copyCommand('copyRecipe','commandsText','copyStatus')
copyCommand('copyCheckpoints','checkpointsText','checkpointStatus')
copyCommand('copyTrain','trainText','trainStatus')
copyCommand('copyPairs','pairsText','pairStatus')
copyCommand('copyStill','stillText','stillStatus')
copyCommand('copyReplay','replayText','replayStatus')
copyCommand('copyOrdinal','ordinalText','ordinalStatus')
copyCommand('copyGPU','gpuText','gpuStatus')
$('jumpOrdinal').onclick=()=>{
  const panel=$('ordinalDemo')
  panel.open=true
  panel.querySelector('summary').focus({preventScroll:true})
  panel.scrollIntoView({block:'start',behavior:'instant'})
}
reset()
try {
  const src=URL.createObjectURL(new Blob([$('actor').textContent],{type:'text/javascript'}))
  demoActorURL=src
  worker=new Worker(src)
  worker.onmessage=respond
  worker.onerror=stopErr
  $('actor').remove()
  Promise.all(data.screens.map(row=>Promise.all(row.map(imageOf)))).then(imgs=>{
    screens=imgs
    data.screens=null
    reset()
  }).catch(stopErr)
} catch(e){stopErr()}


// Shared links to an individual experiment should expose the controls.
const recipeSteps=all('.recipeShortcuts a')
function jumpToStep(key){
 const section=$(key)
 if(!section || !section.matches('#recipe h3'))return false
 $('recipe').open=true
 section.focus({preventScroll:true})
 section.scrollIntoView({block:'start',behavior:'instant'})
 return true
}
// Native fragment navigation also queues hashchange. A delayed refocus can
// steal the next keyboard action if the reader has already opened a demo.
for (const step of recipeSteps)step.addEventListener('click',event=>{
 if(event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)return
 const key=step.hash.slice(1)
 if(!$(key)?.matches('#recipe h3'))return
 if(location.hash!==step.hash){
  try { window.history.pushState(null,'',step.hash) }
  catch { $('recipe').open=true;return }
 }
 event.preventDefault()
 jumpToStep(key)
})
function openDemoStudy(){
 const key=location.hash.slice(1)
 if (!/^[a-zA-Z][a-zA-Z0-9]{0,35}$/.test(key))return
 if(jumpToStep(key))return
 const study=$(key)
 if(!study||!study.matches('#moreChecks details.stCase,#devicePace'))return
 study.open=true
 study.scrollIntoView({block:'start',behavior:'instant'})
}
window.addEventListener('hashchange',openDemoStudy)
const initialStudy=location.hash
window.addEventListener('load',()=>{if(initialStudy && location.hash===initialStudy)openDemoStudy()})

;
// Local paced playback is an independent session. Never touch the teaching player's state.
(()=>{
  const shell=$('devicePace'), button=$('pcButton'), canvas=[$('pcA'),$('pcB')]
  const contexts=canvas.map(v=>v.getContext('2d',{willReadFrequently:true}))
  const config=()=>['scene','query','rate','dwell'].map(k=>$(k).value).join('/')
  const clock=()=>performance.now()
  const fmt=x=>x.toFixed(1)+' ms'
  const response=x=>x>600&&x.toFixed(1)==='600.0'?t('>600 ms',''):fmt(Math.abs(x))
  const tag=i=>'pc'+letters[i]+'result'
  let probe=null, status='ready', inputs, plan0, started, cursor=0, alarm, timeout
  let currentSettings='', replies=[], decisions=[null,null]
  const message=()=>({
    ready: t('Start when ready. All timing stays on this device.',''),
    warm: t('Preparing both policies…',''),
    live: t('Timing consecutive inputs. The clocks include any backlog.',''),
    done: t('Complete. Both clicks were correct and on time.',''),
    miss: t('Complete. At least one order missed its target or deadline.',''),
    cancel: t('Measurement stopped. Start a new run to measure a complete stream.',''),
    error: t('Could not complete local inference. Check WebAssembly support and try again.','')
  })[status]
  function renderLabels(){
    for(let i=0;i<2;i++){
      const dec=decisions[i]
      const prefix=letters[i]+' · '
      if(!dec){
        set(tag(i),prefix+(probe?t('Waiting',''):t('No proposal','')))
        continue
      }
      const labels={early:t('Early · locked input',''),wrong:t('Wrong button',''),late:t('Late',''),hit:t('Hit','')}
      const dest=dec.kind==='hit'?dec.target:t('Target ','')+dec.target
      const when=(dec.delta<0?t(' before activation',''):t(' after activation',''))
      const time=ko?''+(dec.delta<0?'−':'+')+response(dec.delta):response(dec.delta)+when
      set(tag(i),prefix+labels[dec.kind]+' · '+dest+' · '+time)
    }
  }
  // The CSV describes paired replies on the page's monotonic clock. No wall
  // time, names from the page or per-model latency estimates enter this log.
  const complete=()=>!probe&&(status==='done'||status==='miss')&&config()===currentSettings
  function saveRun(){
    if(!complete()||!shell.open||document.hidden)return
    const [scene,query,rate,dwell]=currentSettings.split('/')
    const setup=[data.weightSha,cfg().repo,query.replace(' ','_'),+rate,parseInt(dwell,10),plan0.release,plan0.deadline]
    const view=['rest','alert_1','alert_2','alert_3','alert_4','sorted','enabled']
    const rows=[['model_sha256','layout','instruction','hz','alert_ms','activation_ms','deadline_ms',
      'tick','scheduled_ms','start_delay_ms','returned_ms','response_ms','within_interval','past_deadline_ms',
      'a_view','a_x_px','a_y_px','a_status','b_view','b_x_px','b_y_px','b_status']]
    replies.forEach(({delay,wait,elapsedUs},j)=>{
      const item=plan0.samples[j]
      const row=[...setup,j,item.tm,wait,elapsedUs/1000,delay,Number(delay<=plan0.step),
                 Math.max(0,elapsedUs-1000*plan0.deadline)/1000]
      for(let i=0;i<2;i++){
        const d=decisions[i]
        if(d&&d.tick<j)row.push('','','','ended')
        else if(d&&d.tick===j)row.push(view[item.views[i]],d.x,d.y,d.kind)
        else row.push(view[item.views[i]],'','',j===replies.length-1?'silent':'wait')
      }
      rows.push(row)
    })
    // Only unsigned measurements and fixed ASCII identifiers, even if a
    // select control was edited. No cell may introduce a formula or delimiter.
    if(!rows.every(row=>row.every(x=>typeof x==='number'?
       Number.isFinite(x)&&x>=0:typeof x==='string'&&/^[A-Za-z0-9_]*$/.test(x))))return
    const text=rows.map(row=>row.join(',')).join('\r\n')+'\r\n'
    const file=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}))
    const a=el('a')
    a.download='TickCUA-local-run.csv'
    a.href=file
    a.click()
    setTimeout(()=>URL.revokeObjectURL(file),10000)
  }
  function update(){
    button.disabled=!probe&&(!available()||running||waiting||!demoActorURL)
    button.textContent=probe?t('Stop',''):t('Measure now','')
    const dwell=parseInt($('dwell').value,10)
    set('pcSettings',cfg().repo+' · '+$('query').selectedOptions[0].textContent+
        ' · '+$('rate').value+' Hz · '+dwell+t(' ms alerts',''))
    const note=!probe&&(running||waiting)?t('Pause the player before measuring.',''):message()
    if($('pcStatus').textContent!==note)set('pcStatus',note)
    $('pcExport').hidden=!complete()
    if($('pcLive').hidden)return
    const step=plan0.step
    set('pcScale',t('Bars show time from each scheduled input to the joint reply. Striped bars exceed '+step+' ms (dashed line). Full height means at least '+step*1.5+' ms. Gray marks are unused inputs.',
                    ''+step+''+step*1.5+''))
    renderLabels()
  }
  function halt(next){
    if(probe){probe.terminate();probe=null}
    clearTimeout(alarm)
    clearTimeout(timeout)
    status=next
    $('pcLive').hidden=next!=='done'&&next!=='miss'
    update()
  }
  refreshPace=()=>{
    if(probe&&(running||waiting))return halt('cancel')
    if(config()!==currentSettings){
      currentSettings=config()
      if(probe||!$('pcLive').hidden)return halt('ready')
    }
    if(shell.open||probe)update()
  }
  function start(){
    if(button.disabled)return
    if(probe){halt('cancel');return}
    if(document.hidden||!shell.open)return
    movie.pause()
    currentSettings=config()
    plan0=plan()
    inputs=screens[Number($('scene').value)]
    cursor=0
    replies=[]
    decisions=[null,null]
    $('pcLive').hidden=true
    $('pcPlot').replaceChildren()
    for(const _ of plan0.samples)$('pcPlot').append(el('i'))
    try{
      const w=probe=new Worker(demoActorURL)
      const query=$('query').value
      status='warm'
      update()
      function send(views){
        const frames=contexts.map((ctx,i)=>{
          if(decisions[i])return null
          ctx.drawImage(inputs[views[i]],0,0)
          return ctx.getImageData(0,0,576,352).data
        })
        w.postMessage({sid:1,frames},frames.filter(Boolean).map(f=>f.buffer))
      }
      let sent
      function dispatch(){
        if(w!==probe)return
        const item=plan0.samples[cursor]
        const due=started+item.tm
        sent=clock()
        const remaining=Math.round((due-sent)*1000)
        if(remaining>0){
          alarm=setTimeout(dispatch,remaining/1000)
          return
        }
        try{
          if(cursor===0)w.postMessage({sid:1,query})
          send(item.views)
        }catch(e){halt('error')}
      }
      w.onerror=()=>{if(w===probe)halt('error')}
      w.onmessage=({data:m})=>{
        const end=clock()
        if(w!==probe)return
        if(document.hidden||!shell.open){halt('cancel');return}
        try{
          if(m.error||(m.ready&&m.sha!==data.weightSha)){halt('error');return}
          if(m.ready){
            w.postMessage({sid:1,query})
            send([0,0])
            return
          }
          if(m.reset)return
          if(!Array.isArray(m.results)||m.results.length!==2){halt('error');return}
          for(let i=0;i<2;i++){
            const reply=m.results[i]
            if(decisions[i]&&reply===null)continue
            if(!reply||decisions[i]){halt('error');return}
            const point=reply.click
            if(point===null)continue
            if(!Array.isArray(point)||point.length!==2||!Number.isFinite(point[0])||!Number.isFinite(point[1])
                ||point[0]<0||point[0]>=576||point[1]<0||point[1]>=352){halt('error');return}
          }
          if(status==='warm'){
            status='live'
            $('pcLive').hidden=false
            for(const id of ['pcNext','pcP95','pcBacklog'])set(id,'–')
            update()
            started=clock()
            dispatch()
            return
          }
          const item=plan0.samples[cursor]
          // Keep both inclusive deadlines exact even with fractional browser timer origins.
          const elapsedUs=Math.round((end-started)*1000)
          const delay=(elapsedUs-1000*item.tm)/1000
          const wait=Math.max(0,Math.round((sent-started)*1000)-1000*item.tm)/1000
          const delta=(elapsedUs-1000*plan0.release)/1000
          replies.push({delay,wait,elapsedUs})
          for(let i=0;i<2;i++){
            const r=m.results[i]
            if(r===null||r.click===null)continue
            const p=target(i),[x,y]=r.click
            const wrong=Math.abs(x-p.x)>p.w/2||Math.abs(y-p.y)>p.h/2
            const kind=item.tm<plan0.release?'early':wrong?'wrong':delta>600?'late':'hit'
            decisions[i]={kind,target:p.name,delta,tick:cursor,x,y}
            const c=contexts[i]
            c.save()
            c.beginPath()
            c.arc(x,y,11,0,2*Math.PI)
            c.lineWidth=6
            c.strokeStyle='#062035'
            c.stroke()
            c.lineWidth=3
            c.strokeStyle='#fff'
            c.stroke()
            c.fillStyle=kind==='hit'?'#17dfac':'#fc7946'
            c.fill()
            c.restore()
          }
          const bar=$('pcPlot').children[cursor]
          bar.style.height=Math.max(3,Math.min(100,delay/(plan0.step*1.5)*100))+'%'
          bar.className=delay>plan0.step?'pcOver':'pcUnder'
          const ds=replies.map(x=>x.delay).sort((a,b)=>a-b)
          const j=.95*(ds.length-1),l=Math.floor(j)
          set('pcNext',ds.filter(x=>x<=plan0.step).length+' / '+ds.length)
          set('pcP95',fmt(ds[l]+(j-l)*(ds[Math.ceil(j)]-ds[l])))
          set('pcBacklog',fmt(Math.max(...replies.map(v=>v.wait))))
          cursor++
          if(cursor===plan0.samples.length||decisions.every(Boolean)){
            halt(decisions.every(x=>x&&x.kind==='hit')?'done':'miss')
            return
          }
          renderLabels()
          dispatch()
        }catch(e){halt('error')}
      }
      timeout=setTimeout(()=>{if(w===probe)halt('error')},60000)
    }catch(e){halt('error')}
  }
  shell.addEventListener('toggle',()=>{if(probe&&!shell.open)halt('cancel');else refreshPace()})
  button.addEventListener('click',start)
  $('pcSave').addEventListener('click',saveRun)
  document.addEventListener('visibilitychange',()=>{if(probe&&document.hidden)halt('cancel')})
  window.addEventListener('pagehide',()=>{if(probe)halt('cancel')})
  refreshPace()
})()



;(() => {
  const root=document.getElementById('simonReplay'), c=data.simonCase
  if(!root||!c)return
  const by=id=>root.querySelector('#sr'+id)
  const text=(id,v)=>{by(id).textContent=v}
  const label=(id,v)=>by(id).setAttribute('aria-label',v)
  const frames=c.frames, last=frames.length-1, range=by('Range')
  const ms=n=>n.toFixed(1), unit=n=>ms(n)+' ms'
  const press=new Map(c.clicks.map(a=>[a.tick,a]))
  const lights=new Map(c.flashes.map(a=>[a.button,a]))
  const swatches=['#fff','#4286f4','#f44242','#42f47d','#e7f215']
  let ko=false, names=[], at=2
  const t=(en,kr)=>ko?kr:en
  const short=(id)=>names[id]
  const join=ids=>ids.map(short).join(' → ')
  const slots=[0,1,2,3,4,5]
  range.max=String(frames.length)
  const jumps=slots.map(k=>{
    const b=document.createElement('button')
    b.type='button'
    b.className='srRow'
    b.setAttribute('aria-controls','srStatus srImage srSteps')
    for(let j=0;j<3;j++)b.append(document.createElement('span'))
    b.onclick=()=>show(k)
    by('Events').append(b)
    return b
  })
  function show(k){
    at=Math.max(0,Math.min(k,last))
    const f=frames[at], flash=lights.get(f.lit), click=press.get(at)
    const position=t(['','upper left','upper right','lower left','lower right'],['','','','',''])
    const number=(at+1)+' / '+frames.length
    const lit=f.lit?t(short(f.lit)+' lit',short(f.lit)+''):t('All unlit','')
    const action=click?t('Browser clicked '+short(click.button).toLowerCase(),''+short(click.button)+'')+' · '+unit(click.time):t('Browser run · Waited','')
    const image=by('Image')
    image.alt=f.lit?t('Simon Says. '+short(f.lit)+' button lit at '+position[f.lit]+'.',
      'Simon Says. '+position[f.lit]+' '+short(f.lit)+''):t('Simon Says. No button lit.','')
    image.src='data:image/png;base64,'+c.images[f.lit]
    text('Count',t('Input ','')+number+' · '+unit(f.rgb))
    text('Title',lit)
    text('Flash',flash?t('Flash ','')+ms(flash.on)+'–'+unit(flash.off):t('Neutral input',''))
    text('Action',action)
    text('Reader',f.rearm?t('No new key was written. A fixed reset cleared the key before the click.',
      ''):
      f.write?t('The reader stored a visual key.',''):
      t('The reader’s key slot stayed empty.',''))
    const alt=c.rewrite[at]
    const variant=t('Modified replay · Input ','')+number
    const proposal=t('Proposed action · ','')+(alt.button?
      t('Click '+short(alt.button),short(alt.button)+''):t('Wait',''))
    const memory=t('Stored key · ','')+(alt.stored?short(alt.stored):t('empty',''))
    text('Variant',variant)
    text('Proposal',proposal)
    text('Memory',memory)
    range.value=String(at+1)
    range.setAttribute('aria-valuetext',[number,unit(f.rgb),lit,action,variant,proposal,memory].join(' · '))
    by('Prev').disabled=at===0
    by('Next').disabled=at===last
    jumps.forEach((b,i)=>b.setAttribute('aria-pressed',String(Math.min(at,5)===i)))
  }
  function translate(){
    ko=document.documentElement.lang.startsWith('ko')
    names=t(['Unlit','Blue','Red','Green','Yellow'],['','','','',''])
    root.querySelector('summary').textContent=t('Replay one of the 23 runs that captured all three flashes','')
    text('Goal',t('Flashes','')+' · '+join(c.sequence))
    text('Result',t('Clicks','')+' · '+join(c.clicks.map(a=>a.button))+t(' · Timeout at 15 s',''))
    label('Prev',t('Previous input',''))
    label('Next',t('Next input',''))
    label('Range',t('Select any of the 30 captured inputs',''))
    label('Events',t('Jump to a captured input. Times in milliseconds from episode start.',''))
    const headers=t(['RGB ready','Lit button','Browser click'],['','',''])
    root.querySelectorAll('.srHead span').forEach((node,j)=>{node.textContent=headers[j]})
    jumps.forEach((b,k)=>{
      const f=frames[k],click=press.get(k),tail=k===5
      const stamp=tail?t('25 more',''):unit(f.rgb)
      const chosen=click?short(click.button)+' · '+unit(click.time):t('Wait','')
      const [time,color,action]=b.children
      time.textContent=stamp
      color.textContent=short(f.lit)
      color.className=f.lit?'srMark':''
      color.style.setProperty('--swatch',swatches[f.lit])
      action.textContent=chosen
      b.setAttribute('aria-label',tail?t('Jump to the first of 25 more unlit inputs. All waits.',
          ''):
        [headers[0]+' '+stamp,headers[1]+' '+short(f.lit),chosen].join(', '))
    })
    text('Explanation',t(
      'At 2 Hz, we requested a screenshot every 500 ms. We caught all three 250 ms flashes with no unlit input between them. On input 3 it saw yellow but clicked blue. It later clicked red, skipping yellow. The page waited for a third click to grade the sequence. The 15-second limit expired after two.',
      ''))
    root.querySelector('.srSource summary').textContent=t('Timing and evidence','')
    text('Clock',t(
      'All times are in milliseconds from the start of the episode. The host recorded RGB ready after decoding and hashing each screenshot, using a clock aligned to the browser. Flash intervals and clicks come from the browser. The slider numbers the 30 inputs from 1. The underlying log numbers ticks from 0.',
      ''))
    text('Proof',t(
      'First episode by ID among these 23. Each image matches the recorded RGB hash. A CPU replay reproduced all 30 packets and actions. Key writes come from that replay. A fixed reset clears the key on every proposed click, before the browser receives it.',
      ''))
    text('Why',t('Could the reader keep yellow as it pressed blue?',''))
    text('Intervention',t('On a proposed click, first clear memory and then write again from the same rows, before dispatch. Input 3 proposes blue and stores yellow. We identify each stored key by exact match to the key written from the corresponding isolated flash. The replay uses the same frames and proposes at most one click per input. Move the slider to follow both steps.',
      ''))
    text('OriginalLabel',t('Browser clicks · original run',''))
    text('CounterLabel',t('Predictions · write again on the same input',''))
    text('Original',join(c.clicks.map(v=>v.button)))
    text('Counter',join(c.rewrite.filter(v=>v.button).map(v=>v.button)))
    text('What',t('Among the 23 complete captures at 2 Hz, this change recovered the exact sequence in all nine runs without adjacent repeats. It recovered none of the 14 with repeats. All 648 runs at 10 Hz kept the same click frames and coordinates. These are replay predictions on fixed inputs. We did not rerun the browser.',
      ''))
    text('Key',c.key)
    show(at)
  }
  by('Prev').onclick=()=>show(at-1)
  by('Next').onclick=()=>show(at+1)
  range.oninput=()=>show(Number(range.value)-1)
  translate()
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()


;(()=>{
  const group=document.getElementById('iconControls')
  const activate=()=>{
    const value=group.querySelector('input:checked').value
    for(const item of document.querySelectorAll('#iconFrames figure'))
      item.hidden=item.dataset.mark!==value
    for(const row of document.querySelectorAll('#iconRates tr[data-mark]'))
      row.setAttribute('aria-current',String(row.dataset.mark===value))
    for(const gap of document.querySelectorAll('#iconGap [data-mark]'))
      gap.hidden=gap.dataset.mark!==value
  }
  group.addEventListener('change',activate)
  activate()
})()


;(() => {
  const evidence={"rgb":{"A":"2c1c5eafbd3bd1129a38cb98a3c266af705509df2a632f91fd1db15257b7d99f","B":"2c1c5eafbd3bd1129a38cb98a3c266af705509df2a632f91fd1db15257b7d99f"},"png":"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","csv":"aGlzdG9yeSx0cmlhbCxpbnB1dF8xX2Jhc2VkLHRpY2tfMF9iYXNlZCxzY3JlZW4scmVxdWVzdF9tcyxyZ2JfcmVhZHlfbXMscmdiX3NoYTI1NixtYXRjaGVkX3BuZ19zaGEyNTYKQSx0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtZm9yd2FyZCwxLDAscmVzdCwwLjQ4MywyNS42NTIsMTViN2U1MTlmM2U5NGNmNGY4YzQ5YTgzYTZiMDVmNTAxYzc4MzM5NGQ2ODA1YmE0MjFlZmJiYTkxZDFhNTU2Yiw1ZTgwZWZkODdmOTg3YWQwZTdlNjdhMWI0YWZjYmY1NGUxMzIwMThlY2U3NDVkZDM5ZGU2ZjQ5MThiZWQwODA3CkEsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLWZvcndhcmQsMiwxLHJlc3QsMTAwLjA3NywxMTAuMDUxLDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpBLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1mb3J3YXJkLDMsMixwdWxzZTAsMjAwLjA5MSwyMDkuMjIsMTkzNTU1NTRiNjIwMGQ5MzNkNzM5ZWU2NTBkM2E3YzVmOGUzNzg5MWMzNGY0NWM1NDkyNzY0MGRhNDZlNGIxNyw2MGFkMmRiYjliNGE1M2U5NDQwZjYwNDI5M2Q5YzM3OWM2ZmE1ZWMzYzE5YzhiNzcyNjhkN2Y0NzMyYzZkOWYwCkEsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLWZvcndhcmQsNCwzLHJlc3QsMzAwLjA3NiwzMDguNjUxLDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpBLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1mb3J3YXJkLDUsNCxyZXN0LDQwMC4wOSw0MDguNzA2LDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpBLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1mb3J3YXJkLDYsNSxwdWxzZTEsNTAwLjA4NSw1MTAuMDM1LDc3ODYwNTljN2ZiMjFlZTIzZWEwODFiZjdiMjRjODcxNDczMmNhMTljMzAzYTM0NGJhZjk3MjMwZDQwZjI0YjgsOWIzMDI3NWZhMmUxNjYzZjMxOTExZmM2MGI1ZjJlYTE5YzMxOGUzNDBjN2Q5MmRjMGVlMmYyOGEwZTlmNDBmYgpBLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1mb3J3YXJkLDcsNixyZXN0LDYwMC4wOTgsNjA4LjYxNCwxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQSx0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtZm9yd2FyZCw4LDcscHVsc2UyLDcwMC4wODQsNzA4LjgwNiw0NGU4YmFhZTFiNjM2ODI4Mzc1MWQwZjE3MTFiY2U2OGE4NTdlNjA3NjlkNjZmMTNiYmZiMGY3OWE1MjBjZGU5LGM3YjBlZmM2N2ZkZGQxNWZlNTE0MGUzZmMxNzU3YjI1ZDM4MmUwMTJiMTE4Mzk4MDQzN2YwMTA4OWI5MGIzM2YKQSx0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtZm9yd2FyZCw5LDgscmVzdCw4MDAuMDgzLDgwOS40MzUsMTViN2U1MTlmM2U5NGNmNGY4YzQ5YTgzYTZiMDVmNTAxYzc4MzM5NGQ2ODA1YmE0MjFlZmJiYTkxZDFhNTU2Yiw1ZTgwZWZkODdmOTg3YWQwZTdlNjdhMWI0YWZjYmY1NGUxMzIwMThlY2U3NDVkZDM5ZGU2ZjQ5MThiZWQwODA3CkEsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLWZvcndhcmQsMTAsOSxyZXN0LDkwMC4wNzYsOTA5LjY3NiwxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQSx0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtZm9yd2FyZCwxMSwxMCxwdWxzZTMsMTAwMC4wOTksMTAxMC4xMjcsZGRlODNkYzlhYWE1N2RlYTI0MDM4ZDMyZTk3ODVjNWQwOTBmNzE5MTBmZWQ5NDM0ZjUwZDU2YjE0ODEzNmEzYixlMDRmMDQyNzdkYzM4MWE1Yjk1YmRmNTZjYzY1Y2ZjMGQ2YjY2ZWYyN2JiNzNmNTgwYjA1YzJiNzBkYTMzNTY0CkEsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLWZvcndhcmQsMTIsMTEscmVzdCwxMTAwLjEwNCwxMTEwLjY5NywxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQSx0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtZm9yd2FyZCwxMywxMixyZXNvcnQsMTIwMC4wOTQsMTIwOS45NjEsNzBjMzM1MmMzMGQ0MWJlNmFiZmNhNWVlNzQ2Zjc4NWEzZDA5ODkzMzY3NzMwMjJiMDY0MjIxZGNlN2YyYjZlNSwwYjdhN2QxMDUwMjcwNzI0NDBiZDRiZDZjYzBlNTgxMDIxZjJiNDUxMjNlNWMyNzcwMzdmMzk0YTFiZjA0MmQ0CkEsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLWZvcndhcmQsMTQsMTMscmVzb3J0LDEzMDAuMDgyLDEzMDguOTk2LDcwYzMzNTJjMzBkNDFiZTZhYmZjYTVlZTc0NmY3ODVhM2QwOTg5MzM2NzczMDIyYjA2NDIyMWRjZTdmMmI2ZTUsMGI3YTdkMTA1MDI3MDcyNDQwYmQ0YmQ2Y2MwZTU4MTAyMWYyYjQ1MTIzZTVjMjc3MDM3ZjM5NGExYmYwNDJkNApBLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1mb3J3YXJkLDE1LDE0LHJlYWR5LDE0MDAuMDc5LDE0MDguNjg5LDJjMWM1ZWFmYmQzYmQxMTI5YTM4Y2I5OGEzYzI2NmFmNzA1NTA5ZGYyYTYzMmY5MWZkMWRiMTUyNTdiN2Q5OWYsYjI2NzVmNDM2NDIxMGYwMmZhZTFjMDAwNGNhNmQyMDZjMzAxNjllZjEwYzYzMjI2YmQxODA3ZjI1YTY2ZmMwYwpCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDEsMCxyZXN0LDAuNTQxLDI1LjExMiwxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQix0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtcmV2ZXJzZSwyLDEscmVzdCwxMDAuMDg0LDEwOS42LDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDMsMixwdWxzZTAsMjAwLjA4NCwyMDkuMzgyLGRkZTgzZGM5YWFhNTdkZWEyNDAzOGQzMmU5Nzg1YzVkMDkwZjcxOTEwZmVkOTQzNGY1MGQ1NmIxNDgxMzZhM2IsZTA0ZjA0Mjc3ZGMzODFhNWI5NWJkZjU2Y2M2NWNmYzBkNmI2NmVmMjdiYjczZjU4MGIwNWMyYjcwZGEzMzU2NApCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDQsMyxyZXN0LDMwMC4wNzIsMzA3Ljg4MywxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQix0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtcmV2ZXJzZSw1LDQscmVzdCw0MDAuMTAyLDQwOC44MzEsMTViN2U1MTlmM2U5NGNmNGY4YzQ5YTgzYTZiMDVmNTAxYzc4MzM5NGQ2ODA1YmE0MjFlZmJiYTkxZDFhNTU2Yiw1ZTgwZWZkODdmOTg3YWQwZTdlNjdhMWI0YWZjYmY1NGUxMzIwMThlY2U3NDVkZDM5ZGU2ZjQ5MThiZWQwODA3CkIsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLXJldmVyc2UsNiw1LHB1bHNlMSw1MDAuMDg3LDUxMC4zNDMsNDRlOGJhYWUxYjYzNjgyODM3NTFkMGYxNzExYmNlNjhhODU3ZTYwNzY5ZDY2ZjEzYmJmYjBmNzlhNTIwY2RlOSxjN2IwZWZjNjdmZGRkMTVmZTUxNDBlM2ZjMTc1N2IyNWQzODJlMDEyYjExODM5ODA0MzdmMDEwODliOTBiMzNmCkIsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLXJldmVyc2UsNyw2LHJlc3QsNjAwLjEwMiw2MTAuOTY2LDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDgsNyxwdWxzZTIsNzAwLjA4Nyw3MjQuNDI2LDc3ODYwNTljN2ZiMjFlZTIzZWEwODFiZjdiMjRjODcxNDczMmNhMTljMzAzYTM0NGJhZjk3MjMwZDQwZjI0YjgsOWIzMDI3NWZhMmUxNjYzZjMxOTExZmM2MGI1ZjJlYTE5YzMxOGUzNDBjN2Q5MmRjMGVlMmYyOGEwZTlmNDBmYgpCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDksOCxyZXN0LDgwMC4wODIsODI0LjIzOSwxNWI3ZTUxOWYzZTk0Y2Y0ZjhjNDlhODNhNmIwNWY1MDFjNzgzMzk0ZDY4MDViYTQyMWVmYmJhOTFkMWE1NTZiLDVlODBlZmQ4N2Y5ODdhZDBlN2U2N2ExYjRhZmNiZjU0ZTEzMjAxOGVjZTc0NWRkMzlkZTZmNDkxOGJlZDA4MDcKQix0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtcmV2ZXJzZSwxMCw5LHJlc3QsOTAwLjA4Miw5MTAuMDg4LDE1YjdlNTE5ZjNlOTRjZjRmOGM0OWE4M2E2YjA1ZjUwMWM3ODMzOTRkNjgwNWJhNDIxZWZiYmE5MWQxYTU1NmIsNWU4MGVmZDg3Zjk4N2FkMGU3ZTY3YTFiNGFmY2JmNTRlMTMyMDE4ZWNlNzQ1ZGQzOWRlNmY0OTE4YmVkMDgwNwpCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDExLDEwLHB1bHNlMywxMDAwLjA4NiwxMDA4LjM2MywxOTM1NTU1NGI2MjAwZDkzM2Q3MzllZTY1MGQzYTdjNWY4ZTM3ODkxYzM0ZjQ1YzU0OTI3NjQwZGE0NmU0YjE3LDYwYWQyZGJiOWI0YTUzZTk0NDBmNjA0MjkzZDljMzc5YzZmYTVlYzNjMTljOGI3NzI2OGQ3ZjQ3MzJjNmQ5ZjAKQix0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtcmV2ZXJzZSwxMiwxMSxyZXN0LDExMDAuMDgzLDExMTcuMzEsMTViN2U1MTlmM2U5NGNmNGY4YzQ5YTgzYTZiMDVmNTAxYzc4MzM5NGQ2ODA1YmE0MjFlZmJiYTkxZDFhNTU2Yiw1ZTgwZWZkODdmOTg3YWQwZTdlNjdhMWI0YWZjYmY1NGUxMzIwMThlY2U3NDVkZDM5ZGU2ZjQ5MThiZWQwODA3CkIsdGVzdC0wMDAtcG9zaXRpdmUtMTAwLXJldmVyc2UsMTMsMTIscmVzb3J0LDEyMDAuMTA1LDEyMTAuNDY4LDcwYzMzNTJjMzBkNDFiZTZhYmZjYTVlZTc0NmY3ODVhM2QwOTg5MzM2NzczMDIyYjA2NDIyMWRjZTdmMmI2ZTUsMGI3YTdkMTA1MDI3MDcyNDQwYmQ0YmQ2Y2MwZTU4MTAyMWYyYjQ1MTIzZTVjMjc3MDM3ZjM5NGExYmYwNDJkNApCLHRlc3QtMDAwLXBvc2l0aXZlLTEwMC1yZXZlcnNlLDE0LDEzLHJlc29ydCwxMzAwLjA3MiwxMzExLjk1OCw3MGMzMzUyYzMwZDQxYmU2YWJmY2E1ZWU3NDZmNzg1YTNkMDk4OTMzNjc3MzAyMmIwNjQyMjFkY2U3ZjJiNmU1LDBiN2E3ZDEwNTAyNzA3MjQ0MGJkNGJkNmNjMGU1ODEwMjFmMmI0NTEyM2U1YzI3NzAzN2YzOTRhMWJmMDQyZDQKQix0ZXN0LTAwMC1wb3NpdGl2ZS0xMDAtcmV2ZXJzZSwxNSwxNCxyZWFkeSwxNDAwLjA3OCwxNDA5LjYzNywyYzFjNWVhZmJkM2JkMTEyOWEzOGNiOThhM2MyNjZhZjcwNTUwOWRmMmE2MzJmOTFmZDFkYjE1MjU3YjdkOTlmLGIyNjc1ZjQzNjQyMTBmMDJmYWUxYzAwMDRjYTZkMjA2YzMwMTY5ZWYxMGM2MzIyNmJkMTgwN2YyNWE2NmZjMGMK","pngSha256":"b2675f4364210f02fae1c0004ca6d206c30169ef10c63226bd1807f25a66fc0c","csvSha256":"3f24d91539198d2840582bcd60d44e61d89de520a146d0aa062630112e4baee0"}
  const frame=unpack(evidence.png,'image/png')
  const hashes=unpack(evidence.csv,'text/csv;charset=utf-8')
  const notes=$('filmNotes')
  const images=Array.from(document.querySelectorAll('#exampleScreens img'),im=>[im,im.alt])
  function updateExamples(){
    for(const [im,en] of images)im.alt=t(en,im.dataset.exampleKo)
    const proof=notes.querySelector('details.inputHash')
    if(!proof||proof.querySelector('.exampleDownloads'))return
    const labels=proof.querySelectorAll('code')
    if(labels.length===2)for(const [i,k] of ['A','B'].entries())labels[i].textContent=k+' · '+evidence.rgb[k]
    const source=el('p','exampleSource',t(
      'All 15 inputs per run match lossless captures of the same fixture made later. Only the four alert frames differ in order. The CSV gives separate SHA-256 values for raw RGB and PNG file bytes.',
      ''))
    const links=el('div','exampleDownloads')
    for(const [id,url,file,caption] of [
      ['exampleFrame',frame,'TickCUA-input-15.png',t('Input 15 · Lossless PNG','')],
      ['exampleHashes',hashes,'TickCUA-input-hashes.csv',t('All 30 inputs · CSV','')]]){
      const link=el('a',null,caption+' ↓')
      link.id=id
      link.href=url
      link.download=file
      link.dataset.sha256=id==='exampleFrame'?evidence.pngSha256:evidence.csvSha256
      links.append(link)
    }
    proof.append(source,links)
  }
  new MutationObserver(updateExamples).observe(notes,{childList:true})
  updateExamples()
})()

;
// Generated by web/ordinal_runtime/build.py. No network access.
(() => {
  "use strict";
  const source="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", data="", modelSHA256="777f5ed950e104f6d63f2ce9ddd7f9472e45ebf6fd1dda9020565c1ecd39311d";
  const queries=Object.freeze(["first failed","last failed","first passed","last passed"]);
  function decode(s) {
    const raw=atob(s), bytes=new Uint8Array(raw.length);
    for (let i=0; i<raw.length; ++i) bytes[i]=raw.charCodeAt(i);
    return bytes;
  }
  let compiled;
  async function create(model) {
    if (model===undefined && data) model=decode(data);
    else {
      if (model instanceof ArrayBuffer) model=new Uint8Array(model);
      if (!(model instanceof Uint8Array) || model.length!==399252)
        throw new TypeError("Supply the pinned model.safetensors as bytes.");
      if (!globalThis.crypto?.subtle?.digest)
        throw new Error("Web Crypto is unavailable. Use the embedded Ordinal build or a secure page.");
      model=new Uint8Array(model);
      const hash=new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",model));
      if (Array.from(hash,b=>b.toString(16).padStart(2,"0")).join("")!==modelSHA256)
        throw new Error("Ordinal checkpoint hash mismatch.");
    }
    if (!compiled) compiled=WebAssembly.compile(decode(source));
    const {exports:m}=await WebAssembly.instantiate(await compiled);
    const heap=new Uint8Array(m.memory.buffer);
    heap.set(model,m.weightsPtr());
    m.init();
    const input=m.inputPtr(), info=new Float32Array(heap.buffer,m.infoPtr(),74);
    let ready=false;
    function reset(query) {
      const q=typeof query==="string"
        ? queries.indexOf(query.trim().toLowerCase().replace(/\s+/g," ")) : query;
      if (!Number.isInteger(q) || q<0 || q>=4)
        throw new RangeError("Choose one of "+queries.join(", "));
      m.reset(q);
      ready=true;
    }
    function step(frame) {
      if (!ready) throw new Error("Call reset(query) first.");
      if (!(frame instanceof Uint8Array || frame instanceof Uint8ClampedArray)
          || (frame.length!==576*352*3 && frame.length!==576*352*4))
        throw new TypeError("Expected 576 x 352 contiguous RGB or RGBA bytes.");
      heap.set(frame,input);
      const result=m.step(frame.length/(576*352));
      if (result>0) ready=false;
      return {action:result>0?result:0,changed:result>=0,logit:info[0],
              empty:info[1],retain:result>=0?info[2]:1,probabilities:info.slice(3,10)};
    }
    return Object.freeze({reset,step,memory:()=>info.slice(10)});
  }
  globalThis.TickCUAOrdinal=Object.freeze({create,queries,modelSHA256});
})();

;

;(() => {
  const root=document.getElementById('ordinalDemo')
  const by=id=>document.getElementById('od'+id)
  const label=(id,value)=>{by(id).textContent=value}
  const scene=by('Layout'), query=by('Query')
  const views=[[0,1,0,2,0,3,0,4,0,5,6],[0,4,0,3,0,2,0,1,0,5,6]]
  const count=views[0].length
  const pin='777f5ed950e104f6d63f2ce9ddd7f9472e45ebf6fd1dda9020565c1ecd39311d'
  const ui=()=>data.labels[+scene.value]
  const rank=n=>t('Row '+n,n+'')
  const cueName=cue=>cue==='passed'?t('Passed',''):t('Failed','')
  const other=()=>+query.value<2?2:0
  const command=()=>t([
    'Open the report for the first job that failed.',
    'Open the report for the last job that failed.',
    'Open the report for the first job that passed.',
    'Open the report for the last job that passed.'
  ],[
    '',
    '',
    '',
    ''
  ])[+query.value]
  const sides=['A','B'].map((id,i)=>{
    const pane=by(id), canvas=by(id+'Screen'), log=by(id+'Log')
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    const items=Array.from({length:4},(_,k)=>{
      const line=document.createElement('li')
      const num=document.createElement('span'),name=document.createElement('b')
      const cue=document.createElement('small')
      num.textContent=String(k+1)
      line.append(num,name,cue)
      log.append(line)
      return {line,name,cue}
    })
    return {id,i,pane,canvas,ctx,items,log,border:pane.querySelector('.odPicked'),
            frame:0,at:0,action:0,seen:[],done:false}
  })
  data.labels.forEach((_,i)=>scene.add(new Option('',String(i))))
  scene.value='1'
  query.value='2'
  let actors,images,playing=false,index=0,pending=false,fault='',timer
  const done=()=>sides.every(s=>s.done)

  // This local scoring code is outside the inference API. Indices are 1-based.
  function required(i) {
    const u=ui(), q=+query.value
    const matches=u.pulses.filter(p=>p.result===(q<2?'failed':'passed'))
    const event=matches[(q%2)^i]
    return u.order.indexOf(event.job)+1
  }
  function rowText(n,sorted) {
    const u=ui(), job=sorted?u.order[n-1]:n-1
    return rank(n)+(n<=u.n?' · '+u.names[job]:t(' · outside list',''))
  }
  const correct=s=>s.done && s.frame===6 && s.action===required(s.i)
  function describe(s) {
    const u=ui(),id=s.id,sorted=s.frame>=5,early=s.done && s.frame!==6
    const ok=correct(s)
    const verdict=s.done?ok?t('Correct',''):early?t('Too early',''):
      s.action?t('Wrong row',''):t('No proposal',''):
      index?t('Waiting',''):t('Preview','')
    s.pane.dataset.verdict=s.done?ok?'hit':'miss':index?'wait':'ready'
    s.pane.dataset.action=String(s.action)
    s.pane.dataset.at=s.action?String(s.at):''
    s.pane.dataset.target=s.done?String(required(s.i)):''
    const phase=s.frame===0?t('List locked',''):
      s.frame===5?t('Sorted, still locked',''):
      s.frame===6?t('Buttons enabled',''):t('Alert','')
    const pulse=u.pulses[s.frame-1]
    const alt=pulse?u.names[pulse.job]+' · '+cueName(pulse.result):phase
    s.canvas.setAttribute('aria-label',id+' · '+u.repo+' · '+alt+' · '+verdict)
    s.log.setAttribute('aria-label',id+t(' · Alerts in order',''))
    s.items.forEach(({line,name,cue},k)=>{
      const alert=u.pulses[s.seen[k]-1]
      line.dataset.cue=alert?alert.result:''
      name.textContent=alert?u.names[alert.job]:'—'
      cue.textContent=alert?cueName(alert.result):'\u00a0'
    })
    label(id+'Judge',verdict)
    label(id+'Decision',s.action?rowText(s.action,sorted):index?t('WAIT',''):'—')
    label(id+'Expected',s.done?rowText(required(s.i),true):'—')
    s.border.hidden=!(s.action && s.action<=u.n && s.frame===6)
    if (!s.border.hidden) {
      s.border.style.top=(100*(u.head+(s.action-1)*u.step+1)/352)+'%'
      s.border.style.height=(100*(u.step-2)/352)+'%'
    }
  }
  function render(){
    const ready=!!actors && !fault, complete=done()
    const status=fault?'error':pending?'loading':!ready?'closed':
      complete?'done':playing?'running':index?'paused':'ready'
    root.dataset.state=status
    root.dataset.step=String(index)
    Array.from(scene.options).forEach((op,i)=>{
      const u=data.labels[i]
      op.textContent=u.repo+' · '+u.n+t(' rows','')
    })
    label('Goal',command())
    label('Progress',t('View ','')+index+' / '+count)
    label('Run',playing?t('Pause',''):complete?t('Run again',''):
          index?t('Resume',''):t('Run both',''))
    label('Contrast',other()===0?t('Run “first failed” →',''):
                                    t('Run “first passed” →',''))
    for(const side of sides)describe(side)
    const n=sides.filter(correct).length
    const result=fault==='crypto'?t('Web Crypto is unavailable. Open this page in a secure context.',
      ''):
      fault?t('The ordinal model could not start. Reload in a browser with WebAssembly SIMD.',
        ''):
      !ready?t('Loading the two copies…',''):
      complete?n===2?t('Both orders correct',''):
        t(n+' of 2 orders correct',''+n+''):
      playing?t('Watching the alerts in opposite orders…',''):
      index?t('Paused. Continue or step through the next view.',''):
      t('A and B start with the same list.','')
    if(by('Result').textContent!==result)label('Result',result)
    by('Step').disabled=!ready || playing || complete
    by('Run').disabled=by('Reset').disabled=by('Contrast').disabled=!ready
    scene.disabled=query.disabled=!ready
  }
  function halt(){
    clearTimeout(timer)
    playing=false
  }
  function reset(){
    halt()
    index=0
    for(const s of sides){
      actors[s.i].reset(+query.value)
      s.frame=s.at=s.action=0
      s.done=false
      s.seen=[]
      s.ctx.drawImage(images[+scene.value][0],0,0)
    }
    render()
  }
  function fail(err){
    halt()
    pending=false
    fault=/Web Crypto/.test(String(err))?'crypto':'runtime'
    render()
  }
  function next(){
    if(!actors || fault || done())return
    try {
      for(const s of sides){
        if(s.done)continue
        const frame=views[s.i][index]
        s.ctx.drawImage(images[+scene.value][frame],0,0)
        const rgba=s.ctx.getImageData(0,0,576,352).data
        const r=actors[s.i].step(rgba)
        s.frame=frame
        if(frame>=1 && frame<=4)s.seen.push(frame)
        s.action=r.action
        s.at=index+1
        s.done=!!r.action || s.at===count
      }
      ++index
      if(done())halt()
      render()
      if(playing){
        const k=views[0][index-1]
        timer=setTimeout(next,k===0?270:k===5?750:610)
      }
    } catch(err){fail(err)}
  }
  function play(){
    if(done())reset()
    playing=true
    next()
  }
  by('Run').onclick=()=>{
    if(playing){halt();render()} else play()
  }
  by('Step').onclick=next
  by('Reset').onclick=reset
  by('Contrast').onclick=()=>{
    query.value=String(other())
    reset()
    play()
  }
  scene.onchange=query.onchange=reset
  async function init(){
    if(!root.open){halt();render();return}
    if(pending || actors || fault)return
    pending=true
    render()
    try {
      if(TickCUAOrdinal.modelSHA256!==pin)throw Error('Wrong ordinal model')
      const decoded=screens || Promise.all(data.screens.map(row=>Promise.all(row.map(imageOf))))
      const bytes=await ordinalWeights
      const [imgs,a,b]=await Promise.all([
        decoded,TickCUAOrdinal.create(bytes),TickCUAOrdinal.create(bytes)
      ])
      images=imgs
      actors=[a,b]
      pending=false
      reset()
    } catch(err){fail(err)}
  }
  root.addEventListener('toggle',init)
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  render()
  if(root.open)init()
})();


;(()=>{
  const lookup = data.keyCase
  function repaint(){
    const d=$('kcOrder').value,v=$('kcOffset').value,c=$('kcState').value
    const code=d+v+c
    const item=lookup.cases.find(r=>r.case===code)
    const pair=item.models
    const show=(key,name,row,img)=>{
      set('kc'+key+'Row',t(' · Row '+row,' · '+row+''))
      set('kc'+key+'Name',name||t('No job',''))
      $('kc'+key+'RGB').src=lookup.rgb[img]
    }
    show('First',item.name,item.oldRow,'alert'+d)
    show('Final',item.shown,item.row,code)
    const list=$('kcResponse')
    list.replaceChildren()
    function add(en,kr,fn,decision=false){
      const line=el('tr'),h=el('th','',t(en,kr))
      h.scope='row'
      line.append(h)
      pair.forEach(m=>line.append(el('td',decision?(m.ok?'good':'bad'):'',fn(m))))
      list.append(line)
    }
    const fmt=x=>x===null?t('No row',''):x.toFixed(3).replace('-','−')
    add('Expected slot','',m=>fmt(m.cos))
    add('Best other','',m=>fmt(m.other))
    add('Top click logit','',m=>fmt(m.logit))
    add('First action','',m=>m.action[0]<0?t('Wait',''):'('+m.action[1]+', '+m.action[2]+')')
    add('Outcome','',m=>m.ok?t('Correct',''):m.action[0]<0?t('Omission',''):t('False click',''),true)
    const say = c==='1'?t('Both policies wait when the job disappears.', ''):
        c==='2'?(d==='1'?t('A false match. The pooled policy clicks West run 431 after seeing the alert for West run 438.', ''):
             t('The pooled policy waits after the last digit changes. Reverse the order and try the same edit.', '')):
        v==='0'?t('Both policies find the job in its new row.', ''):
             t('The original policy goes silent. The pooled key still matches the job after the shift.', '')
    set('kcResult',say)
  }
  for(const id of ['kcOrder','kcOffset','kcState'])$(id).addEventListener('change',repaint)

  repaint()
})()

;

;(()=>{
 const rows=[[[308,648,118,0,46,52,0,0,0,0,138,12,138],[83,184,58,0,46,0,0,0,0,0,48,12,48],[118,236,0,0,0,52,0,0,0,0,42,0,42],[107,228,60,0,0,0,0,0,0,0,48,0,48]],[[357,714,0,0,46,104,0,0,0,0,132,2,132],[121,242,0,0,46,0,0,0,0,0,48,2,48],[118,236,0,0,0,52,0,0,0,0,42,0,42],[118,236,0,0,0,52,0,0,0,0,42,0,42]],[[429,861,1,2,0,0,0,0,0,0,144,0,144],[142,286,1,1,0,0,0,0,0,0,48,0,48],[143,287,0,1,0,0,0,0,0,0,48,0,48],[144,288,0,0,0,0,0,0,0,0,48,0,48]]]
 const labels=[["Wrong job",""],["Invalid row",""],["Early or unverified input",""],["No choice",""],["Missed button or report",""],["Late click",""],["Late report",""],["Unconfirmed report",""],["No matching alert",""],["Buttons locked",""],["Job replaced",""]]
 const choices=all('#adFilter input')
 function pick(){
   const k=Number(choices.find(v=>v.checked).value)
   const seed=[0,17,29,41][k], n=k?144:432
   const note=k?t('Seed '+seed+' · Selected kept '+(k===2?64:32)+' epochs.',''+seed+''+(k===2?64:32)+''):
     t('All seeds · Selected kept 32, 64 and 32 epochs for seeds 17, 29 and 41.','')
   set('adChoice',note+(k===0||k===2?t(' At seed 29, Fixed and Selected ran identical weights in separate sessions.',''):''))
   const body=$('adValues')
   body.replaceChildren()
   function row(name,j,base=0){
     const r=body.insertRow(), h=el('th',null,name)
     h.scope='row'
     r.append(h)
     for(const a of rows){
       const x=a[k][j], cell=r.insertCell()
       if(j<2)cell.append(el('b',null,(100*x/base).toFixed(2)+'%'),el('small',null,x+'/'+base))
       else cell.textContent=base?x+'/'+base:String(x)
     }
   }
   function group(name){
     const r=body.insertRow(),h=el('th',null,name)
     r.className='adBreak'
     h.colSpan=4
     r.append(h)
   }
   row(t('Both',''),0,n)
   row(t('Single',''),1,2*n)
   group(t('Failures by cause · trials',''))
   for(let j=0;j<labels.length-3;j++){
     if(rows.some(a=>a[0][j+2]))row(t(...labels[j]),j+2)
   }
   if(body.rows.length===3)row(t('Errors',''),2)
   group(t('Unwanted choices · controls',''))
   for(let j=labels.length-3;j<labels.length;j++)row(t(...labels[j]),j+2,n/3)
 }
 choices.forEach(input=>input.addEventListener('change',pick))

 pick()
})()

;

;(()=>{
 const [results,sheets]=[{"selected":{"dark":{"c":[[125,250,38,0,0],[19,40,38,192,18],[131,262,26,0,0],[35,70,26,192,0]],"d":[[256,54,202,0,-70.13888888888889,-72.22222222222221,-68.40277777777777],[144,166,0,22,7.638888888888888,4.513888888888888,11.11111111111111]]},"light":{"c":[[142,284,4,0,0],[139,280,4,0,4],[143,286,2,0,0],[143,286,2,0,0]],"d":[[285,282,3,0,-1.0416666666666665,-2.4305555555555554,0.0],[281,286,0,5,1.736111111111111,0.3472222222222222,3.819444444444444]]}},"current":{"dark":{"c":[[144,288,0,0,0],[0,0,0,288,0],[144,288,0,0,0],[0,0,0,288,0]],"d":[[288,0,288,0,-100.0,-100.0,-100.0],[144,144,0,0,0.0,0.0,0.0]]},"light":{"c":[[144,288,0,0,0],[141,284,0,0,4],[144,288,0,0,0],[144,288,0,0,0]],"d":[[288,285,3,0,-1.0416666666666665,-2.4305555555555554,0.0],[285,288,0,3,1.0416666666666665,0.0,2.4305555555555554]]}},"change":{"dark":{"c":[[144,288,0,0,0],[30,101,0,18,169],[144,288,0,0,0],[48,131,0,18,139]],"d":[[288,78,210,0,-72.91666666666666,-75.34722222222221,-70.83333333333334],[174,192,0,18,6.25,4.166666666666666,8.680555555555554]]},"light":{"c":[[144,288,0,0,0],[141,284,0,0,4],[144,288,0,0,0],[144,288,0,0,0]],"d":[[288,285,3,0,-1.0416666666666665,-2.4305555555555554,0.0],[285,288,0,3,1.0416666666666665,0.0,2.4305555555555554]]}},"tick":{"dark":{"c":[[144,288,0,0,0],[144,288,0,0,0],[144,288,0,0,0],[144,288,0,0,0]],"d":[[288,288,0,0,0.0,0.0,0.0],[288,288,0,0,0.0,0.0,0.0]]},"light":{"c":[[142,286,0,2,0],[143,287,0,1,0],[142,286,0,2,0],[144,288,0,0,0]],"d":[[284,287,1,4,1.0416666666666665,-0.34722222222222227,3.1249999999999996],[285,286,1,2,0.3472222222222222,-0.6944444444444444,1.736111111111111]]}},"qwen":{"dark":{"c":[[141,285,0,0,3],[143,287,0,0,1],[142,286,0,0,2],[143,287,0,0,1]],"d":[[283,286,1,4,1.0416666666666665,-1.0416666666666665,4.166666666666666],[284,285,1,2,0.3472222222222222,-1.0416666666666665,2.083333333333333]]},"light":{"c":[[139,283,0,0,5],[140,284,0,0,4],[139,283,0,0,5],[140,284,0,0,4]],"d":[[278,280,0,2,0.6944444444444444,0.0,2.083333333333333],[279,279,0,0,0.0,0.0,0.0]]}},"forced_row":{"dark":{"c":[[144,288,0,0,0],[31,106,0,0,182],[144,288,0,0,0],[48,134,0,0,154]],"d":[[288,79,209,0,-72.56944444444446,-75.0,-70.4861111111111],[175,192,1,18,5.902777777777777,3.819444444444444,8.333333333333332]]},"light":{"c":[[144,288,0,0,0],[141,284,0,0,4],[144,288,0,0,0],[144,288,0,0,0]],"d":[[288,285,3,0,-1.0416666666666665,-2.4305555555555554,0.0],[285,288,0,3,1.0416666666666665,0.0,2.4305555555555554]]}},"button":{"dark":{"c":[[144,288,0,0,0],[144,288,0,0,0],[144,288,0,0,0],[144,288,0,0,0]],"d":[[288,288,0,0,0.0,0.0,0.0],[288,288,0,0,0.0,0.0,0.0]]},"light":{"c":[[142,286,0,2,0],[143,287,0,1,0],[142,286,0,2,0],[144,288,0,0,0]],"d":[[284,287,1,4,1.0416666666666665,-0.34722222222222227,3.1249999999999996],[285,286,1,2,0.3472222222222222,-0.6944444444444444,1.736111111111111]]}}},{"dark":"data:image/webp;base64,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","light":"data:image/webp;base64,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"}]
 const policy=$('ptPolicy'),theme=$('ptTheme'),header=$('ptHeader')
 const label=s=>s.selectedOptions[0].textContent
 const signed=v=>Math.abs(v)<.005?'0.00':(v>0?'+':'−')+Math.abs(v).toFixed(2)
 function row(body,name){
   const r=body.insertRow(), th=el('th',null,name)
   th.scope='row'
   r.append(th)
   return r
 }
 function pick(){
   const k=policy.value, mode=theme.value, h=header.value==='blue'?0:1
   const main=results[k][mode]
   const extra=k==='tick'?'button':k==='qwen'?null:'forced_row'
   const points=extra==='button', note=points?t('Button hits',''):t('Row readout','')
   const inputs=$('ptPanel'), body=$('ptCells'), effects=$('ptEffects')
   set('ptCaption',[label(policy),label(theme),label(header)+t(' toolbar','')].join(' · '))
   inputs.style.setProperty('--pt-img','url('+sheets[mode]+')')
   inputs.style.setProperty('--pt-h',h?'bottom':'top')
   body.replaceChildren()
   function score(text,values,j,n,probe=false){
     const r=row(body,text)
     if(probe)r.className='ptProbe'
     for(const a of values.c.slice(2*h,2*h+2)){
       const td=r.insertCell()
       if(n)td.append(el('b',null,(100*a[j]/n).toFixed(2)+'%'),el('small',null,a[j]+'/'+n))
       else td.textContent=String(a[j])
     }
   }
   score(t('Both',''),main,0,144)
   score(t('Single',''),main,1,288)
   score(t('Early',''),main,2)
   score(t('No choice',''),main,3)
   score(t('Wrong row',''),main,4)
   if(extra)score(note,results[extra][mode],0,144,true)
   set('ptNote',points?
      t('TickCUA predicts a point. The main score uses the closest row vertically. For Button hits, both points must land inside the correct button at activation.',
        ''):
      k==='qwen'?
      t('Qwen3-VL-2B used four epochs of LoRA training. It returns a row number or zero to wait.',
        ''):
      t('Selected keeps the ordinal fit with lower training loss. Current and Change replace only its decision to act. They read the current image or its difference from the first. Row readout tests their shared row choice in both orders at known activation, even after an early stop or silence. This diagnostic skips the timing decision.',
        ''))
   effects.replaceChildren()
   for(const key of extra?[k,extra]:[k])for(const [i,a] of results[key][mode].d.entries()){
     const r=row(effects,i?t('Toolbar',''):t('Buttons',''))
     if(key===extra){
       r.className='ptProbe'
       r.children[0].append(el('small',null,note))
     }
     for(let j=0;j<2;j++)r.insertCell().append(el('b',null,String(a[j])),el('small',null,t('only '+a[j+2],''+a[j+2])))
     const ci=el('small',null,'['+signed(a[5])+', '+signed(a[6])+']')
     r.insertCell().append(el('b',null,signed(a[4])),ci)
   }
 }
 for(const s of [policy,theme,header])s.addEventListener('change',pick)

 pick()
})()

;

;(()=>{
 const {counts,sizes}={"counts":[[[[264,535,502,0,0,41,0,0,0,0,0,140,0,140],[144,288,263,0,0,0,0,0,0,0,0,72,0,72],[120,247,239,0,0,41,0,0,0,0,0,68,0,68],[42,84,77,0,0,0,0,0,0,0,0,18,0,18],[51,102,99,0,0,0,0,0,0,0,0,27,0,27],[51,102,87,0,0,0,0,0,0,0,0,27,0,27],[57,114,114,0,0,0,0,0,0,0,0,12,0,12],[51,102,94,0,0,0,0,0,0,0,0,18,0,18],[12,31,31,0,0,41,0,0,0,0,0,38,0,38]],[[96,192,180,0,0,0,0,0,0,0,0,48,0,48],[48,96,88,0,0,0,0,0,0,0,0,24,0,24],[48,96,92,0,0,0,0,0,0,0,0,24,0,24],[14,28,26,0,0,0,0,0,0,0,0,6,0,6],[17,34,33,0,0,0,0,0,0,0,0,9,0,9],[17,34,29,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,30,0,0,0,0,0,0,0,0,6,0,6],[12,24,24,0,0,0,0,0,0,0,0,14,0,14]],[[84,173,166,0,0,19,0,0,0,0,0,47,0,47],[48,96,90,0,0,0,0,0,0,0,0,24,0,24],[36,77,76,0,0,19,0,0,0,0,0,23,0,23],[14,28,26,0,0,0,0,0,0,0,0,6,0,6],[17,34,33,0,0,0,0,0,0,0,0,9,0,9],[17,34,31,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,33,0,0,0,0,0,0,0,0,6,0,6],[0,5,5,0,0,19,0,0,0,0,0,13,0,13]],[[84,170,156,0,0,22,0,0,0,0,0,45,0,45],[48,96,85,0,0,0,0,0,0,0,0,24,0,24],[36,74,71,0,0,22,0,0,0,0,0,21,0,21],[14,28,25,0,0,0,0,0,0,0,0,6,0,6],[17,34,33,0,0,0,0,0,0,0,0,9,0,9],[17,34,27,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,31,0,0,0,0,0,0,0,0,6,0,6],[0,2,2,0,0,22,0,0,0,0,0,11,0,11]]],[[[252,504,475,72,0,0,0,0,0,0,0,102,0,102],[144,288,266,0,0,0,0,0,0,0,0,72,0,72],[108,216,209,72,0,0,0,0,0,0,0,30,0,30],[42,84,80,0,0,0,0,0,0,0,0,18,0,18],[51,102,101,0,0,0,0,0,0,0,0,27,0,27],[51,102,85,0,0,0,0,0,0,0,0,27,0,27],[57,114,112,0,0,0,0,0,0,0,0,12,0,12],[51,102,97,0,0,0,0,0,0,0,0,18,0,18],[0,0,0,72,0,0,0,0,0,0,0,0,0,0]],[[84,168,161,24,0,0,0,0,0,0,0,34,0,34],[48,96,91,0,0,0,0,0,0,0,0,24,0,24],[36,72,70,24,0,0,0,0,0,0,0,10,0,10],[14,28,27,0,0,0,0,0,0,0,0,6,0,6],[17,34,34,0,0,0,0,0,0,0,0,9,0,9],[17,34,30,0,0,0,0,0,0,0,0,9,0,9],[19,38,37,0,0,0,0,0,0,0,0,4,0,4],[17,34,33,0,0,0,0,0,0,0,0,6,0,6],[0,0,0,24,0,0,0,0,0,0,0,0,0,0]],[[84,168,160,24,0,0,0,0,0,0,0,34,0,34],[48,96,89,0,0,0,0,0,0,0,0,24,0,24],[36,72,71,24,0,0,0,0,0,0,0,10,0,10],[14,28,26,0,0,0,0,0,0,0,0,6,0,6],[17,34,34,0,0,0,0,0,0,0,0,9,0,9],[17,34,29,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,33,0,0,0,0,0,0,0,0,6,0,6],[0,0,0,24,0,0,0,0,0,0,0,0,0,0]],[[84,168,154,24,0,0,0,0,0,0,0,34,0,34],[48,96,86,0,0,0,0,0,0,0,0,24,0,24],[36,72,68,24,0,0,0,0,0,0,0,10,0,10],[14,28,27,0,0,0,0,0,0,0,0,6,0,6],[17,34,33,0,0,0,0,0,0,0,0,9,0,9],[17,34,26,0,0,0,0,0,0,0,0,9,0,9],[19,38,37,0,0,0,0,0,0,0,0,4,0,4],[17,34,31,0,0,0,0,0,0,0,0,6,0,6],[0,0,0,24,0,0,0,0,0,0,0,0,0,0]]],[[[254,508,479,48,20,0,0,0,0,0,0,116,6,116],[143,286,262,0,2,0,0,0,0,0,0,72,0,72],[111,222,217,48,18,0,0,0,0,0,0,44,6,44],[41,82,77,0,2,0,0,0,0,0,0,18,0,18],[51,102,100,0,0,0,0,0,0,0,0,27,0,27],[51,102,85,0,0,0,0,0,0,0,0,27,0,27],[53,106,106,0,8,0,0,0,0,0,0,12,2,12],[48,96,92,0,6,0,0,0,0,0,0,18,1,18],[10,20,19,48,4,0,0,0,0,0,0,14,3,14]],[[86,172,166,0,20,0,0,0,0,0,0,48,6,48],[47,94,89,0,2,0,0,0,0,0,0,24,0,24],[39,78,77,0,18,0,0,0,0,0,0,24,6,24],[13,26,26,0,2,0,0,0,0,0,0,6,0,6],[17,34,34,0,0,0,0,0,0,0,0,9,0,9],[17,34,29,0,0,0,0,0,0,0,0,9,0,9],[15,30,30,0,8,0,0,0,0,0,0,4,2,4],[14,28,28,0,6,0,0,0,0,0,0,6,1,6],[10,20,19,0,4,0,0,0,0,0,0,14,3,14]],[[84,168,158,24,0,0,0,0,0,0,0,34,0,34],[48,96,88,0,0,0,0,0,0,0,0,24,0,24],[36,72,70,24,0,0,0,0,0,0,0,10,0,10],[14,28,25,0,0,0,0,0,0,0,0,6,0,6],[17,34,34,0,0,0,0,0,0,0,0,9,0,9],[17,34,29,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,32,0,0,0,0,0,0,0,0,6,0,6],[0,0,0,24,0,0,0,0,0,0,0,0,0,0]],[[84,168,155,24,0,0,0,0,0,0,0,34,0,34],[48,96,85,0,0,0,0,0,0,0,0,24,0,24],[36,72,70,24,0,0,0,0,0,0,0,10,0,10],[14,28,26,0,0,0,0,0,0,0,0,6,0,6],[17,34,32,0,0,0,0,0,0,0,0,9,0,9],[17,34,27,0,0,0,0,0,0,0,0,9,0,9],[19,38,38,0,0,0,0,0,0,0,0,4,0,4],[17,34,32,0,0,0,0,0,0,0,0,6,0,6],[0,0,0,24,0,0,0,0,0,0,0,0,0,0]]],[[[285,573,29,0,0,1,2,0,0,0,0,144,0,144],[143,287,15,0,0,1,0,0,0,0,0,72,0,72],[142,286,14,0,0,0,2,0,0,0,0,72,0,72],[42,84,6,0,0,0,0,0,0,0,0,18,0,18],[50,101,2,0,0,1,0,0,0,0,0,27,0,27],[51,102,7,0,0,0,0,0,0,0,0,27,0,27],[56,113,10,0,0,0,1,0,0,0,0,12,0,12],[50,101,2,0,0,0,1,0,0,0,0,18,0,18],[36,72,2,0,0,0,0,0,0,0,0,42,0,42]],[[94,190,10,0,0,1,1,0,0,0,0,48,0,48],[47,95,5,0,0,1,0,0,0,0,0,24,0,24],[47,95,5,0,0,0,1,0,0,0,0,24,0,24],[14,28,2,0,0,0,0,0,0,0,0,6,0,6],[16,33,1,0,0,1,0,0,0,0,0,9,0,9],[17,34,2,0,0,0,0,0,0,0,0,9,0,9],[18,37,4,0,0,0,1,0,0,0,0,4,0,4],[17,34,1,0,0,0,0,0,0,0,0,6,0,6],[12,24,0,0,0,0,0,0,0,0,0,14,0,14]],[[96,192,10,0,0,0,0,0,0,0,0,48,0,48],[48,96,5,0,0,0,0,0,0,0,0,24,0,24],[48,96,5,0,0,0,0,0,0,0,0,24,0,24],[14,28,1,0,0,0,0,0,0,0,0,6,0,6],[17,34,0,0,0,0,0,0,0,0,0,9,0,9],[17,34,4,0,0,0,0,0,0,0,0,9,0,9],[19,38,3,0,0,0,0,0,0,0,0,4,0,4],[17,34,1,0,0,0,0,0,0,0,0,6,0,6],[12,24,1,0,0,0,0,0,0,0,0,14,0,14]],[[95,191,9,0,0,0,1,0,0,0,0,48,0,48],[48,96,5,0,0,0,0,0,0,0,0,24,0,24],[47,95,4,0,0,0,1,0,0,0,0,24,0,24],[14,28,3,0,0,0,0,0,0,0,0,6,0,6],[17,34,1,0,0,0,0,0,0,0,0,9,0,9],[17,34,1,0,0,0,0,0,0,0,0,9,0,9],[19,38,3,0,0,0,0,0,0,0,0,4,0,4],[16,33,0,0,0,0,1,0,0,0,0,6,0,6],[12,24,1,0,0,0,0,0,0,0,0,14,0,14]]]],"sizes":[[96,48],[48,24],[48,24],[14,6],[17,9],[17,9],[19,4],[17,6],[12,14]]}
 const labels=[["No choice",""],["Early or unverified",""],["Wrong job",""],["Invalid row",""],["Missed button or report",""],["Late click",""],["Late report",""],["Unconfirmed report",""],["No matching alert",""],["Locked",""],["Job replaced",""]]
 const seed=$('cbSeed'), group=$('cbGroup'), body=$('cbData')
 function change() {
   const i=+seed.value, j=+group.value, [n,c]=sizes[j].map(x=>x*(i?1:3))
   const scores=counts.map(a=>a[i][j])
   const gap=n?100*(scores[0][0]-scores[1][0])/n:0
   const diff=n?(gap>0?'+':'')+gap.toFixed(2).replace('-','−')+t(' pp','%p'):'—'
   set('cbStatus',(i?t('Seed ',''):'')+seed.selectedOptions[0].text+' · '+group.selectedOptions[0].text+t(' · Both, Change − Current ','')+diff)
   body.replaceChildren()
   function title(name) {
     const r=body.insertRow(), h=el('th',null,name)
     h.colSpan=5
     r.className='cbSection'
     r.append(h)
   }
   function row(title,k,base=null) {
     const r=body.insertRow(), h=el('th',null,title)
     h.scope='row'
     r.append(h)
     for(const values of scores){
       const x=values[k], cell=r.insertCell()
       if(k<2&&base){
         cell.append(el('b',null,(100*x/base).toFixed(2)+'%'))
         if(!k){
           const bar=el('i'), fill=el('span')
           bar.setAttribute('aria-hidden','true')
           fill.style.width=(100*x/base)+'%'
           bar.append(fill)
           cell.append(bar)
         }
         cell.append(el('small',null,x+'/'+base))
       }else cell.textContent=base===null?String(x):base?x+'/'+base:'—'
     }
   }
   row(t('Both',''),0,n)
   row(t('Single',''),1,2*n)
   row(t('Click ≤100 ms',''),2,2*n)
   title(t('Failed runs by cause',''))
   const split=labels.length-3
   for(let k=0;k<split;k++)if(counts.some(a=>a[0][0][k+3]))row(t(...labels[k]),k+3)
   if(body.rows.length===4)row(t('Failures',''),3)
   title(t('Controls · unwanted choices',''))
   for(let k=split;k<labels.length;k++)row(t(...labels[k]),k+3,c)
 }
 seed.addEventListener('change',change)
 group.addEventListener('change',change)

 change()
})()

;

;(()=>{
 const study={"names":[["","","",""],["OXKHTG","THKXOG","KGHXTO","HOGKXT"]],"events":[[2,221,1],[1,162,2],[0,103,2],[3,280,1]],"positions":[[3,2,1,0],[2,0,3,1]],"targets":[[420,105,71,24],[408,164,71,24],[416,223,71,24],[416,282,71,24]],"runs":{"110":{"goal":0,"point":[421,106],"status":"correct","ns":8933325},"010":{"goal":0,"point":[421,106],"status":"correct","ns":8704230},"100":{"goal":1,"point":[409,166],"status":"correct","ns":8418397},"111":{"goal":2,"point":[417,222],"status":"correct","ns":8049335},"000":{"goal":1,"point":[409,166],"status":"correct","ns":8697607},"011":{"goal":2,"point":[417,222],"status":"correct","ns":8412806},"001":{"goal":0,"point":[421,106],"status":"correct","ns":8366018},"101":{"goal":0,"point":[421,106],"status":"correct","ns":8049376}}}
 const atlas=$('xeAtlas'), radios=all('#nameExchange input')
 const state=key=>+radios.find(r=>r.name==='xe'+key&&r.checked).value
 const verdict=run=>{
   const time=run.ns===null?'':displayMs(run.ns/1e6)+' ms'
   return {
     correct:t('Hit in '+time,''+time),
     wrong:t('Miss in '+time,''+time),
     late:t('Late hit · '+time,''+time),
     early:t('Early point · before activation',''),
     silent:t('No point proposed','')
   }[run.status]
 }
 function paint(){
   if(!atlas.naturalWidth)return
   const s=state('Script'),d=state('Order'),names=study.names[s]
   all('.xeEvents li').forEach((li,j)=>{
     const event=d?3-j:j
     const [uid,cy,kind]=study.events[event]
     const status=j===0?t('First fail',''):kind===1?t('Fail',''):t('Pass','')
     li.querySelector('b').textContent=(j+1)+' · '+status
     const c=li.querySelector('canvas'),ctx=c.getContext('2d')
     const y=event*352+cy-15
     ctx.drawImage(atlas,s*576+37,y,104,30,0,0,104,30)
     ctx.drawImage(atlas,s*576+261,y,24,30,104,0,24,30)
     c.setAttribute('aria-label',t('Job ','')+names[uid])
   })
   const hits=Object.entries(study.runs).filter(([key,r])=>+key[0]===s&&r.status==='correct').length
   set('xeCount',t(hits+' of 4 hits across both orders',''+hits+''))
   for(let e of [0,1]){
     const run=study.runs[''+s+d+e], row=run.goal+1
     const [cx,cy,w,h]=study.targets[run.goal]
     const side=$('xeSide'+e),c=side.querySelector('.xeBoard canvas')
     c.getContext('2d').drawImage(atlas,s*576,(4+e)*352,576,352,0,0,576,352)
     side.querySelector('.xeTop canvas').getContext('2d').drawImage(c,37,cy-15,104,30,0,0,104,30)
     const ordered=study.positions[e].map(i=>names[i])
     c.setAttribute('aria-label',t('Jobs from top to bottom. ','')+ordered.join(', '))
     set('xeGoal'+e,t('Target row '+row,''+row+''))
     const rect=side.querySelector('rect'),line=side.querySelector('line'),point=side.querySelector('.xePoint')
     for(const [key,n] of Object.entries({x:cx-w/2-4,y:cy-h/2-4,width:w+8,height:h+8}))rect.setAttribute(key,n)
     for(const y of ['y1','y2'])line.setAttribute(y,cy+13)
     const shown=run.point&&run.status!=='early'
     point.style.display=shown?'':'none'
     if(shown)point.setAttribute('transform','translate('+run.point.join(' ')+')')
     $('xeVerdict'+e).classList.toggle('xeHit',run.status==='correct')
     set('xeVerdict'+e,verdict(run))
     set('xeXY'+e,run.point?'('+run.point.join(', ')+')':'—')
   }
 }
 atlas.addEventListener('load',paint)
 atlas.addEventListener('error',()=>set('xeCount',t('This browser could not decode the screens.','')))
 radios.forEach(r=>r.addEventListener('change',paint))

 paint()
})()

;

;(()=>{
 const plot=$('oxPlot'),svg=plot.querySelector('svg'),rule=plot.querySelector('i')
 const data=JSON.parse(plot.dataset.values)
 delete plot.dataset.values
 const slide=$('oxRange'),buttons=all('#oxBar button'),legend=all('#oxLegend button')
 const rows=all('#oxPanel tbody tr'),lines=[],dots=[]
 const keys=$('oxKeys'), keyCounts=keys&&JSON.parse(keys.dataset.counts)
 if(keys){
   delete keys.dataset.counts
   slide.setAttribute('aria-controls','oxKeys')
 }
 const sign=v=>v>0?'+':v<0?'−':''
 const px=v=>sign(v)+Math.abs(v)
 const fx=v=>v.toFixed(2)
 const pp=v=>sign(v)+fx(Math.abs(v))
 const band=(a,b)=>'['+[a,b].map(v=>fx(v/100).replace('-','−')).join(', ')+']'
 const value=(i,j)=>data[i][j][0]
 const ratio=n=>n*100/1536
 let active=-1
 for(const n of [0,25,50,75,100]){
   const u=el('span',null,n+'%')
   u.style.top=100-n+'%'
   plot.prepend(u)
 }
 for(let x=-15;x<=15;x+=5){
   const u=el('em',null,px(x))
   u.style.left=(x+15)*100/30+'%'
   plot.append(u)
 }
 legend.forEach((btn,j)=>{
   const color=['#00685a','#a7440c','#653cb0'][j]
   const line=document.createElementNS('http://www.w3.org/2000/svg','polyline')
   line.setAttribute('points',data.map((_,i)=>10*i+','+(1536-value(i,j))).join(' '))
   const dot=el('b')
   for(const e of [btn,line,dot,rows[j].cells[0]])e.style.setProperty('--ox',color)
   rows[j].cells[0].style.color=color
   lines.push(line)
   dots.push(dot)
   svg.append(line)
   plot.append(dot)
   btn.onclick=()=>{
      active=active===j?-1:j
      legend.forEach((other,k)=>{
        other.setAttribute('aria-pressed',k===active)
        const dim=active>=0&&active!==k
        lines[k].classList.toggle('oxFade',dim)
        dots[k].classList.toggle('oxFade',dim)
      })
   }
 })
 const cell=(td,v,a,b)=>td.replaceChildren(el('b',null,v),el('small',null,band(a,b)))
 function show(x){
   x=Math.min(15,Math.max(-15,x))
   slide.value=x
   set('oxLive','')
   const i=x+15,d=data[i],left=i*100/30+'%'
   rule.style.left=left
   buttons[0].disabled=x===-15
   buttons[1].disabled=x===15
   set('oxPx',px(x)+' px')
   const words=[px(x)+' px']
   rows.forEach((tr,j)=>{
     const [k,a,b,lo,hi,gain,loss]=d[j]
     const rate=fx(ratio(k)),delta=pp(ratio(k-value(15,j)))
     dots[j].style.left=left
     dots[j].style.top=(100-ratio(k))+'%'
     cell(tr.cells[1],rate+'%',a,b)
     tr.cells[1].append(el('small',null,k.toLocaleString('en-US')+' / 1,536'))
     cell(tr.cells[2],delta,lo,hi)
     tr.cells[2].append(el('small',null,'↑ '+gain.toLocaleString('en-US')+'   ↓ '+loss.toLocaleString('en-US')))
     words.push(legend[j].textContent+' '+rate+'%')
   })
   if(keys){
     const values=keyCounts[i]
     set('oxKeyPx',px(x)+' px')
     values.forEach((k,j)=>{
       const td=$('oxKeySelected').cells[j+1]
       td.querySelector('b').textContent=fx(ratio(k))+'%'
       td.querySelector('small').textContent=k.toLocaleString('en-US')+'/1,536'
     })
     words.push(t('Separate button test. Original ','')+fx(ratio(values[0]))+'%',
                t('Pooled ','')+fx(ratio(values[1]))+'%')
   }
   slide.setAttribute('aria-valuetext',words.join(', '))
   $('oxDiff').replaceChildren(...[0,2].map(j=>el('span',null,
       legend[j].textContent+' '+pp(ratio(value(i,j)-value(i,1)))+' '+band(d[3+j],d[4+j]))))
 }
 slide.oninput=()=>show(Number(slide.value))
 function labels(){
   const names=[t('One pixel left',''),t('One pixel right','')]
   buttons.forEach((b,i)=>b.setAttribute('aria-label',names[i]))
 }
 labels()

 buttons.forEach((b,i)=>b.onclick=()=>{
   show(Number(slide.value)+2*i-1)
   set('oxLive',slide.getAttribute('aria-valuetext'))
 })
 function select(e){
    const rect=plot.getBoundingClientRect()
    const x=Math.round((e.clientX-rect.left)*30/rect.width)-15
    if(x!==Number(slide.value))show(x)
 }
 plot.onpointermove=e=>{if(e.pointerType==='mouse')select(e)}
 plot.onclick=select
 show(0)
})()

;

;

;(()=>{
 const table=$('alTables'),data=JSON.parse(table.dataset.records)
 delete table.dataset.records
 const metric=$('alMetric'),model=$('alModel')
 const signed=v=>(v>0?'+':v<0?'−':'')+(Math.abs(v)/100).toFixed(2)
 const band=([,a,b])=>'['+signed(a)+', '+signed(b)+']'
 const effect=r=>signed(r[0])+' '+band(r)
 const num=v=>v.toLocaleString('en-US')
 function draw(){
   const k=metric.selectedIndex,j=model.selectedIndex
   const [counts,groups]=data[k],g=groups[j]
   const rule=[
     t('Count a pair only if both orders succeed.',''),
     t('Count each correct trial separately.',''),
     t('Both orders must succeed. The model must also wait in both trials where another item replaces the target.',''),
     t('Count a list only if all four commands succeed in both orders.',''),
     t('Another item replaces the target at unlock.',''),
     t('Both matching alerts are hidden.',''),
     t('The buttons stay disabled.','')
   ][k]
   const error=k>=4?t(' Any action is an error, even an early or invalid choice. A positive gap means more errors.',''):''
   let note=''
   if(j===2)note=t('The job-list adapter gets the same app prompt without retraining.','')
   else if(k>=4)note=t('The row and button rules count the same actions here.','')
   else if(j===1)note=t('TickCUA must hit the target button.','')
   set('alRule',(rule+error+' '+note).trim())
   const pp=t('pp','%p'),gap=t('Gap','')
   const labels=[t('Qwen · app',''),j===2?t('Qwen · jobs',''):'TickCUA',gap+' ('+pp+')']
   table.replaceChildren()
   for(let i=0;i<2;i++){
     const box=el('table')
     box.createCaption().textContent=i?t('Receipt log',''):t('File transfers','')
     const header=box.createTHead().insertRow()
     for(const name of [t('Model',''),t('Familiar',''),t('New themes','')]){
       const th=el('th',null,name)
       th.scope='col'
       header.append(th)
     }
     const body=box.createTBody()
     labels.forEach((label,r)=>{
       const row=body.insertRow(),th=el('th',null,label)
       th.scope='row'
       row.append(th)
       for(let s=0;s<2;s++){
         const td=row.insertCell()
         if(r===2){
           const v=g[3*i+s]
           td.append(signed(v[0]),el('small',null,band(v)))
         }else{
           const a=counts[2*i+s],n=a[0],c=a[r?j+2:1],rate=100*c/n
           const track=el('i'),bar=el('i')
           track.setAttribute('aria-hidden','true')
           bar.style.width=rate+'%'
           track.append(bar)
           td.append(el('b',null,rate.toFixed(2)+'%'),el('small',null,num(c)+' / '+num(n)),track)
         }
       }
     })
     const row=box.createTFoot().insertRow(),th=el('th',null,t('Change in gap',''))
     th.scope='row'
     row.append(th)
     const td=row.insertCell()
     td.colSpan=2
     td.textContent=effect(g[3*i+2])+' '+pp
     table.append(box)
   }
   $('alMean').replaceChildren(t('Mean change in gap across both apps','')+' ',el('strong',null,effect(g[6])+' '+pp))
 }
 metric.onchange=model.onchange=draw

 draw()
})()

;

;(()=>{
 const measurements={"01":[3.463733,9.174745,63.417374,0,4096,1991],"08":[3.496239,10.15848,32.900116,0,4096,1991],"16":[3.168275,10.323393,51.038013,0,4096,1991],"16s":[2.887973,54.072187,163.107783,0,4096,1991],"24":[2.956577,18.181676,127.158208,0,4096,1991],"32":[2.86945,2849.330314,4780.572135,444,4096,1991],"48":[2.77677,9138.689254,14459.543764,3923,4096,1991]}
 const options=all('#oneCore [data-load]')
 function pick(key) {
   options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.load===key)))
   const [mean,p95,max,late,same,uncapped]=measurements[key]
   const count=parseInt(key,10)
   set('ocTag',key==='16s'?t('16 streams arriving together',''):count===1?t('1 stream',''):t(count+' staggered streams',''+count+''))
   for(const [id,v] of [['Service',mean],['Elapsed',p95],['Worst',max]])set('oc'+id,displayMs(v)+' ms')
   set('ocLate',late.toLocaleString('en-US'))
   set('ocExact',same.toLocaleString('en-US')+' / 4,096')
   set('ocNoLimit',uncapped.toLocaleString('en-US')+' / 2,048')
 }
 options.forEach(b=>b.addEventListener('click',()=>pick(b.dataset.load)))

 pick('16')
})()

;

;(()=>{
 const data=JSON.parse($('ordinalEval').dataset.results)
 const seed=$('oeSeed'), arm=$('oeArm'), left=$('oeScores'), right=$('oeDetails')
 const signed=x=>(x<0?'−':x>0?'+':'')+Math.abs(x).toFixed(2)
 const fmt=x=>x.toLocaleString('en-US')
 const update=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 const ci=([x,l,h])=>signed(x)+t(' pp · 95% CI','')+' ['+signed(l)+', '+signed(h)+']'
 function row(table,label,values,n){
   const tr=table.tBodies[0].insertRow(), th=el('th',null,label)
   th.scope='row'
   tr.append(th)
   if(!values) {th.colSpan=4;tr.className='oeGroup';return}
   for(const x of values){
     const td=tr.insertCell()
     if(n){
       td.append(el('b',null,(100*x/n).toFixed(2)+'%'),el('small',null,x+'/'+n))
       if(table===left)td.style.setProperty('--oe',100*x/n+'%')
     }else td.textContent=x
   }
   return tr
 }
 function draw(){
   const [main,won,lost,interaction,deltas,arms]=data[seed.selectedIndex]
   const key=seed.selectedIndex?t('Seed ','')+seed.value:seed.options[0].textContent
   const name=i=>arm.options[i].textContent
   const j=arm.selectedIndex
   update($('oeMain'),key+t(' · 256 new layouts · Ordinal − Qwen in Both ','')+ci(main)+
     t('. Ordinal solved '+fmt(won)+' pairs that Qwen missed. Qwen solved '+fmt(lost)+' that Ordinal missed.',''+fmt(won)+''+fmt(lost)+''))
   for(const table of [left,right])table.tBodies[0].replaceChildren()
   left.caption.textContent=t('Both · 600 ms · ','')+key
   arms.forEach(([n,,,,models],i)=>{
     if(i===1)row(left,t('Diagnostic · 128 reused layouts',''))
     const r=row(left,name(i),models.map(x=>x[0]),n)
     if(i===j){r.className='oeCurrent';r.setAttribute('aria-current','true')}
   })
   row(left,t('Δ (pp)','Δ (%p)'),deltas.map(signed))
   set('oeShift',t('Difference in Δ · Ordinal − Point ','')+ci(interaction))
   update(right.caption,key+' · '+name(j))
   const [n,reached,ticks,button,models]=arms[j]
   const values=i=>models.map(x=>x[i])
   row(right,t('Single',''),values(3),2*n)
   row(right,t('All 8',''),values(2),n/4)
   row(right,t('Both, no deadline',''),values(1),n)
   row(right,t('Failures by first choice · runs',''))
   ;[t('Early',''),t('Wrong row',''),t('Late hit',''),t('Silent','')].forEach((label,i)=>row(right,label,values(4+i)))
   row(right,t('Mean service per input · ms',''))
   row(right,t('Through enable',''),values(8).map(x=>x===null?'—':x.toFixed(2)))
   set('oeButton',t('Wrong includes nonexistent rows. Without the deadline, early choices still fail. Requiring an on-time hit inside the button in both orders gives Point '+button+'/'+n+'.',
     ''+button+'/'+n+''))
   const kept=fmt(reached), total=fmt(2*n), inputs=fmt(ticks), skip=fmt(2*n-reached)
   set('oeTiming',reached?t('All three reached the first enabled screen on '+kept+' of '+total+' runs. We averaged service over '+inputs+' matched inputs through that screen, including repeats and excluding scheduled waits. We excluded '+skip+' runs from timing only.',
     ''+total+''+kept+''+inputs+''+skip+''):
     t('All '+total+' runs lack a common prefix through activation. The dash marks unavailable timing.',
       total+''))
 }
 for(const control of [seed,arm])control.addEventListener('change',draw)

 draw()
})()

;

;(()=>{
const root=document.getElementById('motion')
const plans=JSON.parse(root.dataset.runs)
const inside=([x,y,u,v])=>(x-u)**2+(y-v)**2<=22**2
const mismatches=plans[0].xy.flatMap((v,i)=>inside(v)!==inside(plans[1].xy[i])?[i]:[])
const slider=$('mtSlider')
let step=mismatches.find(x=>x>80)||mismatches[0], raw=false,playing=false,raf,epoch
const panels=plans.map((d,j)=>{
 const part=root.querySelectorAll('.trackPanel')[j],canvas=part.querySelector('canvas')
 const strip=part.querySelector('.contactStrip'),out=part.querySelector('output')
 let stops=[]
 d.xy.forEach((v,i)=>{
   if(i&&inside(d.xy[i-1])===inside(v))return
   const pos=100*i/d.xy.length
   if(i)stops.push((inside(v)?'#d87930':'#218479')+' '+pos+'%')
   stops.push((inside(v)?'#218479':'#d87930')+' '+pos+'%')
 })
 strip.style.background='linear-gradient(to right,'+stops.join(',')+')'
 const sheet=new Image()
 sheet.src='data:image/webp;base64,'+d.rgb
 const c=canvas.getContext('2d')
 c.setTransform(2,0,0,2,0,0)
 c.imageSmoothingEnabled=false
 return {canvas,sheet,c,strip,out,d}
})
function paint(){
 const now=step===396?9900:12.5+step*25
 slider.value=String(step)
 const time=(now/1000).toFixed(3)+' s'
 set('mtTime',time)
 set('mtPlay',playing?t('Pause',''):step===396?t('Replay',''):t('Play',''))
 $('mtGeom').setAttribute('aria-pressed',String(!raw))
 $('mtRaw').setAttribute('aria-pressed',String(raw))
 slider.setAttribute('aria-label',t('Pursuit time',''))
 slider.setAttribute('aria-valuetext',time)
 for(const {canvas,sheet,c,strip,out,d}of panels){
   const q=d.xy[Math.min(step,395)],ok=inside(q)
   c.clearRect(0,0,160,210)
   c.fillStyle='white';c.fillRect(0,0,160,210)
   if(raw){
     const idx=d.received.findLastIndex(x=>x<=now)
     if(idx>=0&&sheet.naturalWidth)c.drawImage(sheet,(idx%d.cols)*160,Math.floor(idx/d.cols)*210,160,210,0,0,160,210)
     out.textContent=idx<0?t('Waiting for RGB',''):t('Frame ','')+(idx+1)+' / '+d.n
   }else{
     const [x,y,u,v]=q
     c.strokeStyle='#d7e2df';c.beginPath();c.moveTo(0,51);c.lineTo(160,51);c.stroke()
     c.fillStyle='#425d60';c.font='bold 10px sans-serif'
     c.fillText(t('Cursor to center',''),10,17)
     c.fillStyle=ok?'#075f5b':'#99440f';c.font='bold 16px sans-serif'
     c.fillText(Math.hypot(x-u,y-v).toFixed(1)+' px',10,39)
     c.fillStyle='#162832';c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.fill()
     c.beginPath();c.moveTo(u-7,v);c.lineTo(u+7,v);c.moveTo(u,v-7);c.lineTo(u,v+7)
     c.lineWidth=4;c.strokeStyle=ok?'#153438':'#fff';c.stroke()
     c.lineWidth=2;c.strokeStyle=ok?'#79f9cd':'#c65216';c.stroke();c.lineWidth=1
     out.textContent=ok?t('Inside',''):t('Outside','')
   }
   out.classList.toggle('miss',!raw&&!ok)
   strip.style.setProperty('--pos',(100*Math.min(395.5,step+.5)/396)+'%')
   canvas.setAttribute('aria-label',d.hz+' Hz · '+time+' · '+out.textContent)
 }
}
const stop=()=>{playing=false;cancelAnimationFrame(raf)}
function update(now){
 if(!playing)return
 const i=Math.min(396,Math.max(0,Math.floor((now-epoch)/25)))
 if(i!==step){step=i;if(i===396)stop();paint()}
 if(playing)raf=requestAnimationFrame(update)
}
$('mtPlay').onclick=()=>{
 if(playing)stop()
 else{if(step===396)step=0; playing=true;epoch=performance.now()-step*25;raf=requestAnimationFrame(update)}
 paint()
}
$('mtJump').onclick=()=>{stop();step=mismatches.find(i=>i>step+1&&i>4&&!mismatches.includes(i-1))??mismatches[0];paint()}
$('mtRaw').onclick=()=>{raw=true;paint()}
$('mtGeom').onclick=()=>{raw=false;paint()}
slider.oninput=()=>{stop();step=Number(slider.value);paint()}

document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();paint()}})
Promise.all(panels.map(({sheet})=>sheet.decode())).then(()=>{root.dataset.ready='yes';paint()})
paint()
})()

;

;(()=>{
 const root=$('paperPair'), payload=JSON.parse(root.dataset.trace)
 const pictures=payload.rgb.map(f=>{
   const im=new Image()
   im.src='data:image/webp;base64,'+f.webp_base64
   return im
 })
 $('ppSave').href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}))
 delete root.dataset.trace
 const slider=$('ppStep'), cards=Array.from(root.querySelectorAll('.ppCard'))
 let timer=0, raw=false
 function render(){
   const n=+slider.value, now=(n/10).toFixed(1)+' s', first=n===2, sorted=n>=17, end=n===21
   $('ppTime').textContent=now+' / 2.1 s'
   slider.setAttribute('aria-valuetext',now)
   $('ppPlay').textContent=timer?t('Ⅱ Pause',''):end?t('↺ Replay',''):t('▶ Play','')
   $('ppRaw').textContent=raw?t('Show marks',''):t('Raw RGB','')
   $('ppRaw').setAttribute('aria-pressed',String(raw))
   for(const [id,pressed] of [['ppFirst',n===2||n===3],['ppSort',sorted&&!end],['ppClick',end]])
     $(id).setAttribute('aria-pressed',String(pressed))
   const desc=[]
   cards.forEach((card,k)=>{
     const trace=payload.traces[k], frame=trace.rgb_indices[n], job=trace.reference.job
     const active=payload.reference_labels[frame].find(o=>o.event!=='none')
     const row=payload.reference_labels[frame].findIndex(o=>o.job===job)+1
     const event=active?active.job+t(active.event==='failed'?' failed':' passed',active.event==='failed'?'':''):
         end?t('Buttons enabled',''):sorted?t('Sorted · locked',''):t('No alert','')
     const memory=n<2?t('Memory empty',''):first?t('Save ','')+job:t('Keep ','')+job
     const point=trace.first_choice.point_xy
     const decision=end?t('Click row ','')+row+t('','')+' ('+point.join(', ')+')':t('Wait','')
     const im=card.querySelector('img')
     if(im.src!==pictures[frame].src)im.src=pictures[frame].src
     const rows=payload.reference_labels[frame].map(o=>o.job).join(', ')
     im.alt=trace.order+' · '+now+' · '+event+' · '+t('Rows from top · ','')+rows
     card.querySelector('.ppEvent').textContent=event
     card.querySelector('.ppKey').textContent=memory
     card.querySelector('.ppAction').textContent=decision
     const band=card.querySelector('.ppBand'), mark=card.querySelector('.ppMark')
     band.hidden=raw||n<2
     band.style.top=(100*payload.reference_labels[frame][row-1].button_xywh_center[1]/352)+'%'
     mark.hidden=raw||!end
     mark.style.left=(100*point[0]/576)+'%'
     mark.style.top=(100*point[1]/352)+'%'
     desc.push(trace.order+' · '+event+' · '+memory+' · '+decision)
   })
   $('ppExplain').textContent=n<2
      ?t('Both streams begin on the same locked list. Nothing has failed yet.',
         '')
      :end?t('The pixels match. TickCUA selects row 1 in A and row 2 in B. Both first choices must be correct on an enabled screen and arrive within 600 ms of activation.',
             '')
      :sorted?t('Both streams now show identical pixels. The saved jobs have moved from rows 2 and 3 to rows 1 and 2. In each run TickCUA waits for the buttons to turn green.',
                '')
      :n<=3?t('At 0.2 s TickCUA saves a visual key from row 2 at (485, 134) in A and row 3 at (482, 190) in B. It waits in both runs while the buttons are gray.',
              '')
      :t('The first failure stays in memory, even when a second job fails. The action is still to wait.',
         '')
   if(!timer)$('ppReadout').textContent=now+' · '+desc.join(' · ')
 }
 function pause(){clearInterval(timer);timer=0}
 for(const [id,n] of [['ppFirst',2],['ppSort',17],['ppClick',21]])$(id).onclick=()=>{pause();slider.value=n;render()}
 slider.oninput=()=>{pause();render()}
 $('ppRaw').onclick=()=>{raw=!raw;render()}
 $('ppPlay').onclick=()=>{
   if(timer)pause()
   else{
     if(+slider.value===21)slider.value=0
     timer=setInterval(()=>{slider.stepUp();if(+slider.value===21)pause();render()},250)
   }
   render()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();render()}})

 render()
})()
