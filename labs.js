(() => {

  'use strict'
  // The collections mirror the archive exercises. The search never leaves this page.
  const groups={
    A:['A · Pier titles','"stone pier"',[
      ['Repairs to Stone Pier'],['Stone blocks for the pier'],['Pier stone deliveries']
    ]],
    B:['B · Permit index','permits AND stone',[
      ['Weekly permits'],['Stone repairs and permits'],['Stone order'],['Cafe permits'],['Permits for stone work'],['Lawn calendar'],['Service times'],['Stone samples']
    ]],
    C:['C · Programme','(pier OR landing) AND repair',[
      ['Pier festival programme'],['Landing repair estimate'],['Boat repair manual'],['Landing permits']
    ]],
    D:['D · Festival','pier AND repair NOT festival',[
      ['Pier repair after festival'],['Pier repair cost'],['Pier festival stalls']
    ]],
    E:['E · Publishers','publisher:"Pier Board" AND title:repair',[
      ['Pier Board repair plan','Town News'],['Repair budget','Pier Board'],['Visitor guide','Pier Board']
    ]],
    F:['F · Monthly notices','published >= 2026-04-01 AND published < 2026-05-01',[
      ['March close','Town News','2026-03-31'],['Spring calendar','Town News','2026-04-01'],['April close','Town News','2026-04-30'],['May calendar','Town News','2026-05-01']
    ]],
    G:['G · Historic register','"Landing Four" OR "Stone Pier"',[
      ['Landing Four repairs','Pier Board','1988-04-14'],['Landing Four renaming','Pier Board','1995-08-12'],['Stone Pier opening','Town News','1996-01-25'],['Hill Park trail','Town News','2001-05-24']
    ]],
    H:['H · OCR transcription','"St0ne Pler" AND repair',[
      ['St0ne Pler repair','Scanned page'],['Stone pier closing','Scanned page']
    ]],
    J:['J · Permits from 1996','("Landing Four" OR "Stone Pier") AND year:1995',[
      ['Stone Pier railing','Pier Board','1996-01-12'],['Stone Pier repair','Pier Board','1998-02-16'],['Stone Pier repaint','Pier Board','2000-03-11']
    ]]
  }
  function searchArchive(group,text){
    if(!groups[group]||typeof text!=='string'||text.length>180)throw Error('Choose a collection and use up to 180 characters.')
    const tokens=text.toLowerCase().match(/"[^"]*"|>=|<=|[:=()<>]|[^\s:()"<>=]+|"/g)||[]
    let i=0
    const take=word=>tokens[i]===word && ++i
    function atom(){
      if(take('not')){
        const f=atom()
        return row=>!f(row)
      }
      if(take('(')){
        const f=either()
        if(!take(')'))throw Error('Close the group with a right parenthesis.')
        return f
      }
      if(take('published')){
        const cmp=tokens[i++],value=tokens[i++]
        if(!['>=','<=','=','>','<'].includes(cmp)||!/^\d{4}-\d\d-\d\d$/.test(value))throw Error('Use a date like published >= 2026-04-01.')
        return ([,,date])=>!!date && ({'>=':date>=value,'<=':date<=value,'>':date>value,'<':date<value,'=':date===value})[cmp]
      }
      const field=tokens[i+1]===':'?tokens[i++]:'title'
      take(':')
      if(field==='year'){
        const year=tokens[i++]
        if(!/^\d{4}$/.test(year))throw Error('Enter a four-digit year such as year:1995.')
        return ([,,date])=>date?.startsWith(year+'-')
      }
      if(!['publisher','title'].includes(field))throw Error('Choose title or publisher as your field.')
      const value=tokens[i++]
      if(!value||['and','or','(',')','"','""'].includes(value))throw Error('Enter a search term and close any quotes.')
      const needle=value.replaceAll('"','')
      return row=>{
        const title=(row[field==='title'?0:1]||'').toLowerCase()
        return (' '+title+' ').includes(' '+needle+' ')
      }
    }
    function both(){
      let f=atom()
      while(take('and')||tokens[i]==='not'){
        const a=f,b=atom()
        f=row=>a(row)&&b(row)
      }
      return f
    }
    function either(){
      let f=both()
      while(take('or')){
        const a=f,b=both()
        f=row=>a(row)||b(row)
      }
      return f
    }
    const check=tokens.length?either():()=>true
    if(i<tokens.length)throw Error('Use AND or OR between terms. Quote a phrase to match it exactly.')
    return groups[group][2].map((row,j)=>[group+(j+1),...row]).filter(([, ...row])=>check(row))
  }
  const names={archive:'Archive search',hash:'Hash comparison',binary:'Binary converter',time:'UTC converter'}
  const searches=['A','G','B','C','D','E','F','H',null,'J']
  function suggested(id){
    if(searches[id-191])return 'archive'
    if([73,74,75,76,77,251,252,253,254,258].includes(id))return 'binary'
    if([221,222,223,224,273,274,275,276,295,344,346,355].includes(id))return 'time'
    if([247,248,249,289,293,336,342,343,348,349].includes(id))return 'hash'
  }
  function controls(key,id){
    if(key==='archive'){
      const g=searches[id-191]||'A'
      return `<p>Practice on a fictional collection. Search whole words with AND, OR, NOT or double quotes. Choose a different collection to try a new query.</p>
        <label>Collection<select id="collection">${Object.entries(groups).map(([k,[label]])=>`<option value="${k}" ${g===k?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>Query<input id="query" maxlength="180" autocomplete="off" spellcheck="false" placeholder="Enter a query or leave blank for all records"></label>
        <div class="inline"><button type="button" class="chip" id="example">Load example</button><button type="button" class="chip" id="empty">Clear</button></div>`
    }
    if(key==='hash')return `<p>Edit either text to see how a single change affects a SHA-256 digest. Each input is hashed as UTF-8 exactly as shown, without an extra line break.</p>
      <label>Original<input id="master" value="abc" maxlength="2048" spellcheck="false"></label><label>Working copy<input id="copy" value="abd" maxlength="2048" spellcheck="false"></label>`
    if(key==='binary')return `<p>Toggle a bit to add or remove its place value. An octet has eight bits and can represent 0 through 255.</p>
      <div class="bits">${[128,64,32,16,8,4,2,1].map((n,i)=>`<label>${n}<input type="checkbox" data-bit="${n}" ${[1,4,7].includes(i)?'checked':''}><span></span></label>`).join('')}</div>
      <label>Decimal value<input id="decimal" type="number" min="0" max="255" value="73"></label>`
    if(key==='time')return `<p>Subtract the signed zone offset and any clock error from the recorded time. A fast clock has a positive error.</p>
      <label>Recorded local time<input id="local" type="datetime-local" value="2026-06-12T01:15"></label>
      <label>UTC offset in minutes<input id="offset" type="number" min="-720" max="840" value="120"></label>
      <label>Clock error in minutes<input id="drift" type="number" min="-1440" max="1440" value="3"></label>`
  }
  function mount(root,key){
    const $=s=>root.querySelector(s)
    const result=$('output')
    function refresh(event){
      if(key==='archive'){
        const group=$('#collection').value
        if(event?.target.id==='collection')$('#query').value=''
        try{
          const found=searchArchive(group,$('#query').value)
          result.textContent=found.length+' matching record'+(found.length===1?'':'s')+'\n\n'+found.map(([id,title,source,date])=>[id,title,source,date].filter(Boolean).join(' · ')).join('\n')
        }catch(e){result.textContent=e.message}
      }
      if(key==='hash'){
        const a=traceHash($('#master').value), b=traceHash($('#copy').value)
        result.textContent=(a===b?'Identical digests':'Different digests')+'\n\nOriginal\n'+a+'\n\nWorking copy\n'+b
      }
      if(key==='binary'){
        const bits=[...root.querySelectorAll('[data-bit]')], decimal=$('#decimal')
        if(event?.target.dataset.bit)decimal.value=bits.reduce((n,bit)=>n+(bit.checked?Number(bit.dataset.bit):0),0)
        const n=decimal.valueAsNumber
        if(!Number.isInteger(n)||n<0||n>255){result.textContent='Enter a whole number from 0 to 255.';return}
        bits.forEach(bit=>bit.checked=!!(n&Number(bit.dataset.bit)))
        result.textContent='Binary  '+n.toString(2).padStart(8,'0')+'   Hex  '+n.toString(16).toUpperCase().padStart(2,'0')+'\n'+(bits.filter(b=>b.checked).map(b=>b.dataset.bit).join(' + ')||'0')+' = '+n
      }
      if(key==='time'){
        const epoch=$('#local').valueAsNumber
        const ms=epoch-60000*($('#offset').valueAsNumber+$('#drift').valueAsNumber)
        result.textContent=Number.isFinite(ms)&&$('#offset').validity.valid&&$('#drift').validity.valid?new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC':'Enter a valid date and offsets in minutes.'
      }
    }
    root.addEventListener('input',refresh)
    if(key==='archive'){
      $('#example').onclick=()=>{$('#query').value=groups[$('#collection').value][1];refresh()}
      $('#empty').onclick=()=>{$('#query').value='';refresh()}
    }
    refresh()
  }
  globalThis.labTools={suggested,names,controls,mount,searchArchive}

})()
