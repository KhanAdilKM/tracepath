(() => {

  'use strict'
  const $ = selector => document.querySelector(selector)
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const rich = text => esc(text).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br>')
  const num = (v,n=2) => String(v).padStart(n,'0')
  const icon = (name,size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${icons[name]}</svg>`
  const sprite = (name,size,cls='') => `<img class="pixel ${cls}" src="assets/${name}.png" width="${size}" height="${size}" alt="">`
  const action = (act,name,label,extra='') => `<button type="button" class="icon-btn" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}" ${extra}>${icon(name,19)}</button>`
  const link = (url,label,cls='') => `<a class="${cls}" href="#${url}">${label}</a>`
  const tracks = [linuxTrack, networkingTrack, ethicsTrack, osintTrack, forensicsTrack, caseTrack]
  const art = ['linux','network','security','osint','disk','briefcase']
  const colors = ['#48e7b3','#65b4ff','#bd8cff','#ffa765','#ff80a9','#ffd369']
  const levels = [], modules = []
  tracks.forEach((t,i) => {
    Object.assign(t,{id:i+1, color:colors[i], image:art[i], levels:[]})
    t.modules.forEach((m,j) => {
      Object.assign(m,{id:modules.length+1,index:j+1,track:t})
      modules.push(m)
      for(const l of m.levels){
        const xp = i===5 ? 50 : 25
        const time = l.commands?.length>1 ? 8 : i===5 ? 10 : 5
        Object.assign(l,{id:levels.length+1,module:m,track:t,xp,time})
        levels.push(l)
        t.levels.push(l)
      }
    })
  })
  const storageKey = 'tracepath.v1'
  const today = (offset=0) => {
    const d=new Date()
    d.setDate(d.getDate()-offset)
    return [d.getFullYear(),num(d.getMonth()+1),num(d.getDate())].join('-')
  }
  function clean(value){
    const obj = value || {}
    const valid = id=>Number.isInteger(id) && !!levels[id-1]
    const unique = list => [...new Set(Array.isArray(list)?list.filter(valid):[])]
    const notes = {}
    const practice = {}
    for(const [id,value] of Object.entries(obj.practice||{})){
      if(valid(Number(id))&&Number.isInteger(value?.stage)&&value.stage>=0&&value.stage<=5&&/^\d{4}-\d{2}-\d{2}$/.test(value.date)){
        practice[Number(id)]={date:String(value.date),stage:value.stage}
      }
    }
    for (const [id, text] of Object.entries(obj.notes||{})){
      if ((id==='0'||valid(+id)) && typeof text==='string' && text.trim()) notes[Number(id)]=text.slice(0,5000)
    }
    return {
      version:1, done:unique(obj.done), saved:unique(obj.saved), notes, practice,
      last:valid(obj.last)?obj.last:1,
      name:typeof obj.name==='string' && obj.name.trim()?obj.name.trim().slice(0,24):'Learner',
      avatar:[0,1,2,3].includes(obj.avatar)?obj.avatar:0,
      days:[...new Set(Array.isArray(obj.days)?obj.days.filter(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)):[])],
      large:!!obj.large, still:!!obj.still
    }
  }
  let state=clean(), canSave=true, toastTimer
  try {state=clean(JSON.parse(localStorage.getItem(storageKey)))} catch {canSave=false}
  function save(){
    try {localStorage.setItem(storageKey,JSON.stringify(state));canSave=true}
    catch {canSave=false;toast('Storage unavailable. Export a backup in Settings.')}
  }
  function toast(message){
    const el=$('#toast')
    el.textContent=message
    el.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>el.classList.remove('show'),3300)
  }
  const done = l => state.done.includes(l.id)
  const count = list => list.filter(done).length
  const nextIn = list => list.find(l=>!done(l))
  const current = () => nextIn(levels.slice(state.last-1)) || nextIn(levels) || levels[0]
  const percent = (n,total) => n && n/total<.01 ? (100*n/total).toFixed(1) : Math.floor(n/total*100)
  const meter = (n,total) => `<div class="meter" role="progressbar" aria-label="Levels complete" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${n/total*100}%"></i></div>`
  const xpTotal = () => state.done.reduce((n,id)=>n+levels[id-1].xp,0)
  function streak(){
    const first=state.days.includes(today())?0:1
    let i=first
    while (state.days.includes(today(i))) i++
    return i-first
  }
  const routes={
    home:['Dashboard','LayoutDashboard'],path:['Learning path','Route'],terminal:['Terminal','SquareTerminal'],cases:['Case files','FolderSearch'],
    guide:['Field guide','BookOpen'],notes:['Notebook','NotebookPen'],saved:['Bookmarks','Bookmark'],badges:['Achievements','Trophy'],review:['Review','History'],
    settings:['Settings','Settings'],level:['Lesson','Route']
  }
  let route, param, active, reviewing, trackFilter=0, search='', session, freeTerminal
  const intervals=[0,1,3,7,14,30]
  function due(){
    const date=today()
    return levels.filter(l=>state.practice[l.id]?.date<=date).sort((a,b)=>state.practice[a.id].date.localeCompare(state.practice[b.id].date))
  }
  function recordPractice(needsHelp){
    const id=active.id
    const prior=state.practice[id]
    if(!needsHelp && prior?.date>today())return
    const stage=needsHelp?0:Math.min(intervals.length-1,(prior?.stage||0)+1)
    state.practice[id]={stage,date:today(-intervals[stage])}
  }
  const popup=$('#popup')
  function closeNav(){
    document.body.classList.remove('menu-open')
    $('#scrim').hidden=true
    $('#nav-button')?.setAttribute('aria-expanded','false')
  }
  function chrome(){
    const section=route==='level' ? reviewing?'review':active.track.id===6?'cases':'path' : route
    const counts={saved:state.saved.length,review:due().length}
    const nav=key=>`<a href="#${key}" class="nav-item"${section===key?' aria-current="page"':''}>${icon(routes[key][1])}${routes[key][0]}${counts[key]?`<span class="count">${counts[key]}</span>`:''}</a>`
    const n=state.done.length
    $('#sidebar').innerHTML=`
      <div class="brand-row">${link('home',sprite('brand',37)+'Tracepath','brand')}${action('closeNav','X','Close menu','id="close-menu"')}</div>
      <nav>
        ${['home','path','terminal','cases','review'].map(nav).join('')}
        <div class="group-label">Library</div>
        ${['guide','notes','saved','badges'].map(nav).join('')}
      </nav>
      <div class="nav-footer">
        <a class="side-progress" href="#path">
          <div class="between"><strong>Overall progress</strong><b>${percent(n,levels.length)}%</b></div>
          ${meter(n,levels.length)}
          <span>${n} / ${levels.length} levels</span>
        </a>
        ${nav('settings')}
        <div class="status"><i></i>${canSave?'Offline ready':'Session only'}</div>
      </div>`
    const s=streak()
    $('#top').innerHTML=`
      <div class="hgroup">${action('nav','Menu','Open menu','id="nav-button" aria-controls="sidebar" aria-expanded="false"')}
        <h1>${route==='level'?link(reviewing?'review':active.track.id===6?'cases':`path/${active.track.id}`,icon('ArrowLeft')+esc(reviewing?'Review':active.track.title),'back'):routes[route][0]}</h1>
      </div>
      <div class="stats">
        ${link('badges',`${sprite('fire',22)}<span>${s}<span class="stat-long"> day${s===1?'':'s'}</span></span>`,'stat')}
        ${link('badges',`${sprite('bolt',20)}<span>${xpTotal().toLocaleString()} XP</span>`,'stat')}
        <span class="divider"></span>
        <button data-act="profile" class="avatar" aria-label="Learner profile" title="${esc(state.name)}">${sprite('avatar'+state.avatar,39)}${icon('ChevronDown',16)}</button>
      </div>`
    document.body.classList.toggle('large',state.large)
    document.body.classList.toggle('still',state.still)
    document.title=`${active?active.title:routes[route][0]} · Tracepath`
  }
  const eyebrow = text => `<div class="kicker">${text}</div>`
  function dashboard(){
    const l=current(),all=state.done.length===levels.length, started=state.done.length||state.last!==1
    return `
      <section class="hero">
        <div class="scene"><span class="twinkle"></span><span class="twinkle second"></span></div>
        <div class="hero-copy">
          <div class="hero-meta"><span class="level-label">LEVEL ${num(l.id,3)}</span><span>${esc(l.track.title)}</span></div>
          <h2 class="${l.title.length>24?'smaller':''}">${all?'Path complete!':esc(l.title)}</h2>
          <p>${all?'You finished all 360 levels. Pick a skill to practice again.':l.id===1?'Get to know the Linux terminal and run your very first command.':esc(l.module.description)}</p>
          <div class="hero-actions">
            ${link(all?'path':'level/'+l.id,`${all?'Review levels':started?'Continue learning':'Start learning'}${icon('ArrowRight',19)}`,'btn primary')}
            ${all?'':`<span class="duration">${icon('Clock',16)}${l.time} min</span>`}
          </div>
        </div>
      </section>
      <div class="section-head"><h2>Learning path</h2>${link('path','View all levels'+icon('ArrowRight',17),'accent-link')}</div>
      <section class="track-grid" aria-label="Course tracks">${tracks.map(t=>{
        const n=count(t.levels)
        return `<a href="#path/${t.id}" class="track-card" style="--accent:${t.color}">
          <div class="card-art">${sprite(t.image,66)}</div>
          <div class="card-corner">${n===t.levels.length?icon('CircleCheck',20):icon('ArrowUpRight',20)}</div>
          <h3>${esc(t.title)}</h3>
          <div class="between numbers"><span>${n} / ${t.levels.length} levels</span><span>${percent(n,t.levels.length)}%</span></div>
          ${meter(n,t.levels.length)}
        </a>`
      }).join('')}</section>`
  }
  const searchBox = (key,placeholder) => `<label class="search">${icon('Search',18)}<input id="${key}" type="search" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off"></label>`
  const empty = (ico,title,body,url='path',text='Explore levels') => `<div class="panel empty">${icon(ico,36)}<h2>${title}</h2><p>${body}</p>${url?link(url,text+icon('ArrowRight',17),'btn') : ''}</div>`
  function levelRow(l,showTrack=false,review=false){
    return link('level/'+l.id+(review?'/review':''),`<span class="level-no ${done(l)?'passed':''}">${done(l)?icon('Check',18):num(l.id,3)}</span>
    <div class="grow"><strong>${esc(l.title)}</strong>${showTrack?`<small>${esc(l.track.title)} · ${esc(l.module.title)}</small>`:''}</div>
    ${state.saved.includes(l.id)?icon('Bookmark',16):''}
    <span class="kind">${l.commands?'Terminal':l.order?'Sequence':l.pairs?'Matching':l.answers?'Short answer':'Quiz'}</span>${icon('ChevronRight',17)}`,'level-row')
  }
  function reviewPage(){
    const ready=due()
    const soon=Object.values(state.practice).map(v=>v.date).filter(d=>d>today()).sort()[0]
    return `<div class="intro"><p>Retry a missed question, then revisit it after 1, 3, 7, 14 and 30 days. A correct review extends the interval. Opening a solution or making a mistake brings the lesson back here for more practice.</p></div>
    ${ready.length?`<div class="section-head"><h2>Ready now · ${ready.length}</h2>${link('level/'+ready[0].id+'/review','Start review'+icon('ArrowRight',17),'accent-link')}</div>
      <div class="panel">${ready.map(l=>levelRow(l,true,true)).join('')}</div>`:
      empty('CheckCheck',soon?'All caught up':'Your review queue',soon?'Your next review is scheduled for '+soon+'.':'Complete your first lesson to schedule a review for tomorrow.','level/'+current().id,'Continue learning')}`
  }
  function pathway(){
    trackFilter=tracks[param-1]?param:0
    search=''
    return `<div class="intro"><p>Start with level 001 and work through the tracks in order. You can jump to any lesson for practice.</p></div>
      <div class="toolbar">${searchBox('find','Search all levels')}<select id="filter" aria-label="Choose a track"><option value="0">All tracks</option>${tracks.map(t=>`<option value="${t.id}"${trackFilter===t.id?' selected':''}>${num(t.id)} · ${esc(t.title)}</option>`).join('')}</select></div>
      <div id="results">${pathResults()}</div>`
  }
  function pathResults(){
    const q=search.toLowerCase().trim()
    if(q){
      const matches=levels.filter(l=> (!trackFilter||l.track.id===trackFilter) && [num(l.id,3),l.title,l.track.title,l.module.title,l.lesson,l.task,l.evidence,...(l.commands||[])].join(' ').toLowerCase().includes(q))
      return matches.length?`<p class="muted">${matches.length} matching level${matches.length===1?'':'s'}</p><div class="panel">${matches.map(l=>levelRow(l,true)).join('')}</div>`:empty('Search','No levels found','Try a command, a topic or a level number.',null)
    }
    return tracks.filter(t=>!trackFilter||trackFilter===t.id).map(t=>{
      const next=nextIn(t.levels) || t.levels[0]
      return `<section class="course" style="--accent:${t.color}">
        <div class="course-heading">
          ${sprite(t.image,62)}
          <div class="grow">${eyebrow(`TRACK ${num(t.id)} &nbsp;·&nbsp; ${count(t.levels)} / ${t.levels.length} LEVELS`)}<h2>${esc(t.title)}</h2>
          <p>${esc(t.description)}</p></div>
          ${link('level/'+next.id,(count(t.levels)?nextIn(t.levels)?'Continue':'Review':'Start track')+icon('ArrowRight',17),'btn')}
        </div>
        ${t.modules.map(m=>`<details class="panel module" ${m===next.module && (trackFilter || current().track===t)?'open':''} id="module-${m.id}">
          <summary><span class="mod-index">${num(m.index)}</span><strong class="grow">${esc(m.title)}</strong><span class="muted">${count(m.levels)} / ${m.levels.length}</span>${icon('ChevronDown',17)}</summary>
          <p>${esc(m.description)}</p>${m.levels.map(l=>levelRow(l)).join('')}</details>`).join('')}
        </section>`}).join('')
  }
  function caseList(){
    return `<div class="intro"><p>Six investigations bring together the skills from the first five tracks. Work from the supplied fictional records, save your findings in your notebook and test your conclusions.</p></div>
      <div class="case-list">${caseTrack.modules.map((m,i)=>{
        const l=nextIn(m.levels), n=count(m.levels)
        return `<section class="panel case-card" style="--accent:${colors[i]}">
        <div class="between">${sprite(art[i],48)}${eyebrow('CASE '+num(i+1))}</div>
        <h2>${esc(m.title)}</h2><p>${esc(m.description)}</p>
        <div class="between"><span class="muted">${n} / 10 levels</span>
        ${link('level/'+(l||m.levels[0]).id, (n===0?'Open case':l?'Continue':'Review')+icon('ArrowRight',17),'accent-link')}</div></section>`
      }).join('')}</div>`
  }


  // Lesson sessions are disposable. Only a successful check credits a level.
  function shuffle(list){
    const result=[...list]
    for(let k=result.length-1;k>0;k--){
      const j=Math.floor(Math.random()*(k+1))
      ;[result[k],result[j]]=[result[j],result[k]]
    }
    return result
  }
  function indices(list) {
    const s=shuffle(list.map((_,i)=>i))
    if (s.every((x,i)=>x===i)) s.push(s.shift())
    return s
  }
  const prompt = shell=>`<span class="prompt">learner<span>:</span><b>${esc(shell.cwd().replace(/^\/home\/learner(?=\/|$)/,'~'))}</b>$</span>`
  function makeTerminal(files){
    const shell=createShell(files)
    return {shell,lines:[],history:[],pos:0,draft:''}
  }
  function terminalView(term,standalone=false){
    return `<section class="terminal ${standalone?'full':''}">
      <div class="terminal-top"><span>${icon('Terminal',18)}Practice shell</span><div class="inline">${action('clear','Trash2','Clear screen')}${action('resetShell','RotateCcw','Reset simulated files and shell')}</div></div>
      <div class="console">
        <div id="history" role="log">${term.lines.join('')}</div>
        <form id="cmd" autocomplete="off"><label for="command">${prompt(term.shell)}</label><input aria-label="Terminal command" id="command" maxlength="2048" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"><button aria-label="Run command" title="Run command">${icon('Send',16)}</button></form>
      </div>
    </section>`
  }
  function playground(){
    if(!freeTerminal)freeTerminal=makeTerminal()
    return `<div class="intro"><p>Experiment in a simulated Linux shell. Your files stay here until you reset or reload. Type <code>help</code> to see the available commands.</p></div>
    ${terminalView(freeTerminal,true)}
    <div class="inline wrap shortcuts"><strong>Try a command</strong>${['pwd','ls -la','cat welcome.txt','tree cases','help'].map(c=>`<button class="chip" data-act="insert" data-val="${c}">${c}</button>`).join('')}</div>
    <section class="panel explain"><h3>Practice tips</h3><p>Use ↑ and ↓ for previous commands. Press Tab to complete a name. Try <code>help grep</code> for a short manual.</p>
      ${link('path/1','Explore Linux lessons'+icon('ArrowRight',16),'accent-link')}</section>`
  }
  const getTerm = ()=>active?session.term:freeTerminal
  function inputCommand(){
    const term=getTerm(), input=$('#command'), line=input.value.trim()
    if(!line || session?.passed && active) return
    const prefix=prompt(term.shell)
    const result=term.shell.run(line)
    term.history.push(line)
    term.pos=term.history.length
    term.draft=''
    input.value=''
    if(result.clear)term.lines=[]
    else term.lines.push(`<div>${prefix} ${esc(line)}</div>${result.output?`<pre class="${result.ok?'':'error'}">${esc(result.output)}</pre>`:''}`)
    if(term.lines.length>120)term.lines.shift()
    $('#history').innerHTML=term.lines.join('')
    $('#cmd label').innerHTML=prompt(term.shell)
    scrollConsole()
    if(active) {
      if(active.check(term.shell,line,result,session.step)){
        session.step++
        if(session.step===active.commands.length)pass()
        else {
          $('#step').innerHTML=stepText()
          $('#hint').innerHTML=hintBody()
          $('#feedback').innerHTML=`<p class="positive">Step ${session.step} complete. Keep going in this shell.</p>`
        }
      }else if(!result.clear){
        retry(result.ok?'The command ran. Check the requested command, file and options for this step.':'The shell could not run that command. Check the message above and try again.')
      }
    }
    if(!session?.passed||!active)input.focus()
  }
  function scrollConsole(){
    const c=$('.console')
    if(c)c.scrollTop=c.scrollHeight
  }
  function stepText(){
    return active.commands?.length>1 ?`<div class="step"><span>Step ${session.step+1} of ${active.commands.length}</span><p>${rich(active.steps[session.step])}</p></div>`:''
  }
  function hintBody(){
    const l=active
    const solution = l.commands?`<code>${esc(l.commands[session.step])}</code>`:l.pairs?l.pairs.map(([a,b])=>`${rich(a)} → ${rich(b)}`).join('<br>'): l.order?l.order.map((t,i)=>`${i+1}. ${rich(t)}`).join('<br>'):rich((l.answers||l.choices)[0])
    return `<summary>${icon('Lightbulb',17)}Show hint</summary><p>${rich(l.hint)}</p>
      <details><summary>${icon('Eye',17)}Reveal ${l.commands?'command':'answer'}</summary><p>${solution}</p></details>`
  }
  function arrangement(){
    return session.order.map((id,i)=>`<div class="sort-line"><b>${i+1}</b><span class="grow">${rich(active.order[id])}</span>
    ${action('up','ArrowUp','Move up',`data-val="${i}" ${i?'':'disabled'}`)}
    ${action('down','ArrowDown','Move down',`data-val="${i}" ${i<session.order.length-1?'':'disabled'}`)}</div>`).join('')
  }
  function exercise(l){
    if(l.commands)return terminalView(session.term)
    let fields
    if(l.choices) fields=shuffle(l.choices.map((_,i)=>i)).map((id,i)=>`<label class="option"><input type="radio" required name="pick" value="${id}"><b>${'ABCDEFGH'[i]}</b><span>${rich(l.choices[id])}</span></label>`).join('')
    if(l.answers)fields='<input class="answer" aria-label="Your answer" required name="answer" maxlength="400" placeholder="Type your answer…" spellcheck="false" autocomplete="off" autocapitalize="off">'
    if(l.order)fields=`<p class="muted">Use the arrows to put the items in order.</p><div id="arrange">${arrangement()}</div>`
    if(l.pairs){
      const options=indices(l.pairs).map(i=>`<option value="${i}">${esc(l.pairs[i][1])}</option>`).join('')
      fields=l.pairs.map(([a],i)=>`<label class="match">${rich(a)}<select name="pair${i}" required><option value="">Choose a match…</option>${options}</select></label>`).join('')
    }
    return `<form id="exercise"><fieldset>${fields}</fieldset><button class="btn primary check">Check answer${icon('Check',18)}</button></form>`
  }
  function bookmarkBtn(){
    const saved=state.saved.includes(active.id)
    return action('bookmark','Bookmark',saved?'Remove bookmark':'Bookmark level',`id="bookmark" aria-pressed="${saved}"`)
  }
  function exhibit(id){
    const picture=(file,title,alt)=>`<figure class="picture"><img src="assets/${file}.png" alt="${alt}"><figcaption>${title}</figcaption></figure>`
    if([211,215,220].includes(id))return picture('park','Frame P1 · Archive illustration','Striped tower on the left, circular pond and a three-arch bridge on the right.')
    if(id===216)return picture('bridge','Wide archive frame','A four-arch bridge.')+picture('crop','Crop shared online','A right-aligned crop showing three arches.')
    if([331,333,334,336,337,339,340].includes(id))return picture('stage','P9 · Festival attachment','Tower to the left of a MOSS 25 stage, bridge to the right, trees behind.')
    return ''
  }
  function evidence(text,title='Evidence'){
    const long=text.split('\n').some(row=>row.length>32)
    return `<div class="evidence"><div>${icon('FileText',16)}${esc(title)}
    ${long?'<button class="wrap-lines" type="button" aria-pressed="false">Wrap lines</button>':''}</div><pre tabindex="0">${esc(text)}</pre></div>`
  }
  const toolButton=key=>key?`<button class="btn tool-btn" data-act="tool" data-val="${key}">${icon(({archive:'FileSearch',binary:'Boxes',hash:'Fingerprint',time:'Clock'})[key],17)}${labTools.names[key]}</button>`:''
  function openTool(key){
    modal(labTools.names[key],`<section id="lab-tool">${labTools.controls(key,active?.id)}<output></output></section>`,'wide')
    labTools.mount($('#lab-tool'),key)
  }
  function lesson(){
    const l=active, m=l.module
    if(!done(l)&&!reviewing)state.last=l.id
    save()
    session={passed:false,needsHelp:false,step:0,order:l.order?indices(l.order):null,term:l.commands?makeTerminal(m.files):null}
    return `
      <section class="lesson" style="--accent:${l.track.color}">
        <div class="lesson-head">
          <div>${eyebrow('LEVEL '+num(l.id,3)+' &nbsp; / &nbsp; '+esc(m.title))}
          <h2>${esc(l.title)}</h2></div>
          <div class="inline">${action('levelList','List','Module levels')}${action('note','NotebookPen','Level notes')}${bookmarkBtn()}</div>
        </div>
        <div class="steps-bar">${m.levels.map(k=>link('level/'+k.id,`<span class="visually-hidden">${esc(k.title)}</span>`,[done(k)?'done':'',l===k?'here':''].join(' '))).join('')}</div>
        <div class="lesson-grid">
          <section class="reading">
            <div class="inline facts"><span>${icon('Clock',15)} ${l.time} min</span><span>${sprite('bolt',15)} ${l.xp} XP</span>${done(l)?'<span class="positive">Completed</span>':''}</div>
            ${m.files?`<p class="brief">${esc(m.description)}</p>`:''}
            <p>${rich(l.lesson)}</p>
            ${exhibit(l.id)}
            ${toolButton(labTools.suggested(l.id))}
            ${l.evidence?evidence(l.evidence,l.source):''}
            ${m.files?`<details class="files"><summary>${icon('FolderSearch',18)}All case records</summary>${Object.entries(m.files).map(([k,v])=>evidence(v,k)).join('')}</details>`:''}
            <div class="inline lesson-links">${link('path/'+l.track.id,icon('Route',16)+' Track outline','text-link')}${action('guide','BookOpen','Quick field guide')}</div>
          </section>
          <section class="panel activity">
            ${eyebrow(l.commands?'TERMINAL LAB':l.order?'SEQUENCE':l.pairs?'MATCHING':l.answers?'SHORT ANSWER':'KNOWLEDGE CHECK')}
            <h3>${rich(l.task)}</h3>
            <div id="step">${stepText()}</div>
            ${exercise(l)}
            <div id="feedback" aria-live="polite"></div>
            <details id="hint">${hintBody()}</details>
          </section>
        </div>
      </section>`
  }
  function submitExercise(form){
    if(session.passed)return
    const values=new FormData(form)
    const normalize = x=>String(x).trim().toLowerCase().replace(/\s+/g,' ')
    const l=active
    let correct=0, total=1
    if(l.choices)correct=+(values.get('pick')==='0')
    if(l.answers)correct=+l.answers.some(a=>normalize(a)===normalize(values.get('answer')))
    if(l.pairs||l.order){
      const items=l.pairs||session.order
      total=items.length
      correct=items.filter((v,i)=>l.pairs?String(i)===values.get('pair'+i):v===i).length
    }
    if(correct===total)pass()
    else retry((total>1?`${correct} of ${total} in the right place. `:'Try again. ')+'Review the lesson or open a hint below.')
  }
  function retry(text){
    flagReview()
    $('#feedback').innerHTML=`<p class="error">${text}</p>`
  }
  function flagReview(){
    if(!session||session.passed||session.needsHelp)return
    session.needsHelp=true
    recordPractice(true)
    save()
    chrome()
  }
  function pass(){
    if(session.passed)return
    session.passed=true
    const l=active, isNew=!done(l)
    if(isNew)state.done.push(l.id)
    recordPractice(session.needsHelp)
    if(!state.days.includes(today()))state.days.push(today())
    save()
    chrome()
    $('#hint').hidden=true
    if($('#cmd'))$('#cmd').hidden=true
    if($('#exercise')){
      $('#exercise fieldset').disabled=true
      $('.check').hidden=true
    }
    $('.steps-bar .here').classList.add('done')
    const next=reviewing?due().find(k=>k!==l):nextIn(levels.slice(l.id)) || nextIn(levels)
    const target=reviewing?next?'level/'+next.id+'/review':'review':next?'level/'+next.id:'badges'
    const caption=reviewing?next?'Next review':'Review queue':next?'Next level':'See achievements'
    $('#feedback').innerHTML=`<div class="success"><div class="inline">${icon('CircleCheck',21)}${isNew?'Level complete! &nbsp; +'+l.xp+' XP':'Review complete'}</div><p>${rich(l.explanation)}</p>
      ${session.needsHelp?link('review','Saved for more practice'+icon('History',15),'reminder'):''}
      <div class="inline wrap">${link(target,caption+icon('ArrowRight',17),'btn primary')}${action('retry','RotateCcw','Practice again')}</div></div>`
    scrollConsole()
    $('#feedback a.primary').focus({preventScroll:true})
    $('#feedback').scrollIntoView({block:'nearest',behavior:state.still?'instant':'auto'})
  }


  function guideRows(value=''){
    const q=value.trim().toLowerCase()
    const terms=fieldGuide.filter(row=>row.join(' ').toLowerCase().includes(q))
    return terms.map(([name,text,i])=>`<details class="panel definition" style="--accent:${colors[i-1]}"><summary><strong class="grow">${esc(name)}</strong><span>${esc(tracks[i-1].title)}</span>${icon('ChevronDown',16)}</summary><p>${rich(text)}</p></details>`).join('')||'<p class="muted">No terms match. Try a shorter search.</p>'
  }
  function guide(){
    return `<div class="intro"><p>Look up a term or a command without leaving the site.</p></div>
      ${active?'':`<div class="inline wrap tools">${Object.keys(labTools.names).map(toolButton).join('')}</div>`}
      ${searchBox('term','Search the field guide')}<div id="dictionary">${guideRows()}</div>`
  }
  function notes(){
    const rows=Object.entries(state.notes)
    return `<div class="between intro"><p>Write notes from any level or keep a general scratchpad.</p><button data-act="note" class="btn">${icon('PencilLine',16)}Scratchpad</button></div>
    ${rows.length?`<div class="case-list">${rows.map(([id,text])=>{
      const l=levels[id-1]
      return `<div class="panel case-card">${eyebrow(l?'Level '+num(id,3):'General')}<h3>${l?esc(l.title):'Scratchpad'}</h3><p class="note-preview">${esc(text)}</p><div class="between"><button data-act="note" data-val="${id}" class="accent-link">${icon('PencilLine',16)} Edit note</button>${l?link('level/'+id,'Open level'+icon('ArrowRight',16),'text-link'):''}</div></div>`
    }).join('')}</div>`:empty('NotebookPen','Your notebook is empty','Use the notebook icon in a lesson to capture a command, clue or question.','level/'+current().id,'Go to lesson')}`
  }
  function bookmarks(){
    return state.saved.length?`<div class="intro"><p>Return to the lessons you saved. Use the bookmark in a lesson to remove it.</p></div><div class="panel">${state.saved.map(id=>levelRow(levels[id-1],true)).join('')}</div>`:empty('Bookmark','No bookmarks yet','Use the bookmark icon inside a level to keep it here.')
  }
  function badges(){
    const list=[
      ['First steps','Complete a level',state.done.length,1,'brand'],
      ['On a roll','Finish ten levels',state.done.length,10,'fire'],
      ['Case closed','Finish an entire case',Math.max(...caseTrack.modules.map(m=>count(m.levels))),10,'briefcase'],
      ...tracks.map(t=>[t.title,'Finish this track',count(t.levels),t.levels.length,t.image]),
      ['Pathfinder','Complete the entire path',state.done.length,levels.length,'bolt']
    ]
    return `<div class="intro"><p>Each new level earns 25 XP, or 50 XP in Case Files. Complete or review a lesson each day to keep your streak going.</p></div>
      <div class="case-list">${list.map(([title,desc,progress,total,img])=>`<div class="panel badge ${progress>=total?'earned':''}">${sprite(img,46)}
        <div class="grow"><h3>${esc(title)}</h3><p>${esc(desc)} · ${Math.min(progress,total)} / ${total}</p>${meter(Math.min(total,progress),total)}</div>${icon(progress>=total?'CircleCheck':'LockKeyhole',18)}</div>`).join('')}</div>`
  }
  function preferences(){
    return `<div class="intro"><p>Tracepath works locally. Your progress and notes live in this browser profile. Keep a backup before clearing site data or switching browsers.</p></div>
      <section class="panel prefs">
        <div class="setting">${sprite('avatar'+state.avatar,46)}<div class="grow"><h3>${esc(state.name)}</h3><p>${state.done.length} levels complete · ${xpTotal()} XP</p></div>
          <button class="btn" data-act="profile">Edit profile</button></div>
        <label class="setting"><span class="grow">Larger lesson text</span><input type="checkbox" data-pref="large" ${state.large?'checked':''}></label>
        <label class="setting"><span class="grow">Reduce motion</span><input type="checkbox" data-pref="still" ${state.still?'checked':''}></label>
        <div class="setting"><div class="grow"><h3>Local backup</h3><p>${canSave?'Saved in this browser':'Storage unavailable. Export before leaving.'}</p></div>
          <div class="inline wrap"><button data-act="export" class="btn">${icon('Download',16)}Export</button><button data-act="import" class="btn">${icon('Upload',16)}Import</button><input id="file" type="file" accept=".json,application/json" hidden></div></div>
        <div class="setting"><div class="grow"><h3>Reset learning data</h3><p>Clear your progress, profile, notes and bookmarks.</p></div><button data-act="reset" class="btn danger">Reset data</button></div>
      </section>
      <section class="panel explain"><h3>About the lab</h3><p>The terminal simulates a small set of Linux commands and a fixed clock. All network traffic, records and cases are fictional examples. Work only with permission and keep real personal information out of your notes.</p>
      <p>Keyboard shortcuts &nbsp; <kbd>Ctrl</kbd> + <kbd>K</kbd> searches levels. <kbd>Esc</kbd> closes a dialog.</p></section>`
  }
  function modal(title,body,cls=''){
    popup.className=cls
    popup.innerHTML=`<div class="modal-head"><h2 id="popup-title">${esc(title)}</h2>${action('close','X','Close dialog')}</div><div class="modal-body">${body}</div>`
    popup.showModal()
  }
  function profile(){
    modal('Learner profile',`<form id="profile">
      <label>Display name<input class="answer" maxlength="24" required name="name" value="${esc(state.name)}"></label>
      <p>Choose an avatar</p>
      <div class="inline avatars">${[0,1,2,3].map(i=>`<label><input type="radio" name="avatar" aria-label="${['Violet','Mint','Orange','Blue'][i]} avatar" value="${i}" ${state.avatar===i?'checked':''}>${sprite('avatar'+i,58)}</label>`).join('')}</div>
      <button class="btn primary">Save changes</button></form>`)
  }
  function editNote(id){
    modal(id?levels[id-1].title:'Scratchpad',`<form id="note" data-id="${id}"><label>${id?'Level '+num(id,3)+' notes':'Personal notes'}<textarea id="notepad" maxlength="5000" placeholder="Write here…" autofocus>${esc(state.notes[id]||'')}</textarea></label>
      <div class="between"><button class="btn primary">Save note</button>${state.notes[id]?`<button class="btn danger" type="button" data-act="delete" data-val="${id}">Delete</button>`:''}</div></form>`)
    $('#notepad').focus()
  }
  let onConfirm
  function confirmChange(title,body,button,fn){
    onConfirm=fn
    modal(title,`<p>${body}</p><div class="inline"><button class="btn" data-act="close">Cancel</button><button data-act="confirm" class="btn danger">${button}</button></div>`)
  }
  function backup(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url
    a.download=`Tracepath-${today()}.json`
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  async function restore(input){
    const file=input.files[0]
    input.value=''
    if(!file)return
    try{
      if(file.size>20*1024*1024)throw Error()
      const obj=JSON.parse(await file.text())
      if(obj?.version!==1 || !['saved','done','days'].every(key=>Array.isArray(obj[key])) || !obj.notes || typeof obj.notes!=='object')throw Error()
      const next=clean(obj)
      confirmChange('Import backup?',`This backup has ${next.done.length} completed levels and ${Object.keys(next.notes).length} notes. Importing replaces your current learning data.`,'Replace data',()=>{state=next;save();render();toast('Backup restored')})
    }catch{toast('Choose a valid Tracepath JSON backup.')}
  }
  function render(){
    closeNav()
    if(popup.open)popup.close()
    const [page,id,source]=location.hash.slice(1).split('/')
    reviewing=source==='review'
    route=Object.hasOwn(routes,page)?page:'home'
    param=Number(id)
    active=route==='level'?levels[param-1]:null
    if(route==='level'&&!active)route='path'
    session=null
    chrome()
    const pageContent={home:dashboard,path:pathway,cases:caseList,terminal:playground,level:lesson,saved:bookmarks,guide,notes,badges,settings:preferences,review:reviewPage}
    $('#content').innerHTML=pageContent[route]()
    window.scrollTo(0,0)
    if($('#command')&&matchMedia('(min-width: 950px)').matches)$('#command').focus({preventScroll:true})
    else $('#content').focus({preventScroll:true})
    scrollConsole()
  }
  function navigate(){
    document.body.classList.add('menu-open')
    $('#scrim').hidden=false
    $('#nav-button').setAttribute('aria-expanded','true')
    $('#close-menu').focus()
  }
  function toggleSaved(){
    const id=active.id, saved=state.saved.includes(id)
    if(saved)state.saved=state.saved.filter(n=>n!==id)
    else state.saved.unshift(id)
    save()
    chrome()
    $('#bookmark').outerHTML=bookmarkBtn()
    toast(saved?'Bookmark removed':'Level bookmarked')
  }
  function resetShell(){
    if(active) {
      if(session.passed)return render()
      session.term=makeTerminal(active.module.files)
      session.step=0
      $('#step').innerHTML=stepText()
      $('#hint').innerHTML=hintBody()
      $('#feedback').innerHTML=''
    }else freeTerminal=makeTerminal()
    $('.terminal').outerHTML=terminalView(getTerm(),!active)
    $('#command').focus()
  }
  function moveItem(i,delta){
    const order=session.order, j=i+delta
    if(j<0||j>=order.length)return
    ;[order[i],order[j]]=[order[j],order[i]]
    $('#arrange').innerHTML=arrangement()
    $(`#arrange button[data-val="${j}"][data-act="${delta===1?'down':'up'}"]:not([disabled])`)?.focus()
  }
  const actions={
    nav:navigate,closeNav,close:()=>popup.close(),profile,bookmark:toggleSaved,tool:openTool,
    levelList:()=>modal(active.module.title,active.module.levels.map(l=>levelRow(l)).join(''),'wide'),
    guide:()=>{modal('Quick field guide',guide(),'wide');$('#term').focus()},
    note:val=>editNote(Number(val??active?.id??0)),
    delete:id=>confirmChange('Delete note?','This will remove the saved note from this browser.','Delete',()=>{delete state.notes[id];save();if(!active)render();toast('Note deleted')}),
    up:i=>moveItem(+i,-1),down:i=>moveItem(+i,1),
    clear:()=>{getTerm().lines=[];$('#history').innerHTML='';$('#command')?.focus()},
    resetShell:()=>confirmChange('Reset practice shell?','This restores the simulated files and clears your commands for this session. Your completed levels are safe.','Reset shell',resetShell),
    insert:c=>{$('#command').value=c;$('#command').focus()},
    retry:render,export:backup,import:()=>$('#file').click(),
    reset:()=>confirmChange('Reset learning data?','This permanently clears your local learning data. Export a backup first if you want to keep it.','Reset everything',()=>{state=clean();freeTerminal=null;save();render();toast('Learning data reset')}),
    confirm:()=>{popup.close();onConfirm()}
  }
  document.addEventListener('click',event=>{
    if(event.target.matches('.wrap-lines')){
      const wrap=event.target.closest('.evidence').classList.toggle('wrapped')
      event.target.setAttribute('aria-pressed',String(wrap))
      event.target.textContent=wrap?'Align columns':'Wrap lines'
    }
    if(event.target.closest('#hint details summary'))flagReview()
    const btn=event.target.closest('[data-act]')
    if(btn)actions[btn.dataset.act](btn.dataset.val)
    const anchor=event.target.closest('a')
    if(anchor){
      if(anchor.classList.contains('skip')){event.preventDefault();$('#content').focus();return}
      closeNav()
      popup.close()
      if(anchor.hash===location.hash) {
        event.preventDefault()
        if(route!=='level')render()
      }
    }
    if(!btn && event.target.closest('.console') && !getSelection().toString())$('#command')?.focus()
  })
  document.addEventListener('input',event=>{
    const {id,value}=event.target
    if(id==='find'){search=value;$('#results').innerHTML=pathResults()}
    if(id==='term')$('#dictionary').innerHTML=guideRows(value)
  })
  document.addEventListener('change',event=>{
    const el=event.target
    if(el.id==='filter'){
      trackFilter=+el.value
      history.replaceState(null,'','#path'+(trackFilter?'/'+trackFilter:''))
      $('#results').innerHTML=pathResults()
    }
    if(el.id==='file')restore(el)
    if(el.dataset.pref){state[el.dataset.pref]=el.checked;save();chrome()}
  })
  document.addEventListener('submit',event=>{
    event.preventDefault()
    const form=event.target, data=new FormData(form)
    if(form.id==='cmd')inputCommand()
    if(form.id==='exercise')submitExercise(form)
    if(form.id==='note'){
      const id=form.dataset.id, text=$('#notepad').value
      if(!text.trim()){toast('Write something before saving.');return}
      state.notes[id]=text
      save()
      popup.close()
      if(!active)render()
      toast(canSave?'Note saved':'Note saved for this session only')
    }
    if(form.id==='profile'){
      state.name=data.get('name').trim()||'Learner'
      state.avatar=Number(data.get('avatar'))
      save()
      popup.close()
      if(route==='settings')render()
      else chrome()
      toast('Profile updated')
    }
  })
  document.addEventListener('keydown',event=>{
    if(popup.open)return
    if(event.key==='Escape')closeNav()
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
      event.preventDefault()
      if(route!=='path')location.hash='path'
      setTimeout(()=>$('#find')?.focus(),50)
    }
    if(event.target.id!=='command')return
    const t=getTerm(),input=event.target
    if(event.key==='Tab'&&!event.shiftKey && input.value && input.selectionStart===input.value.length){
      const completed=t.shell.complete(input.value)
      if(input.value!==completed){event.preventDefault();input.value=completed}
    }
    if(event.key==='ArrowUp'||event.key==='ArrowDown'){
      event.preventDefault()
      if(t.pos===t.history.length)t.draft=input.value
      t.pos=Math.max(0,Math.min(t.history.length,t.pos+(event.key==='ArrowUp'?-1:1)))
      input.value=t.history[t.pos]??t.draft
    }
  })
  window.addEventListener('hashchange',render)
  render()

})()
