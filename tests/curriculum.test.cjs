const test = require('node:test')
const assert = require('node:assert/strict')
for (const name of ['shell','linux','networking','ethics','osint','forensics','cases','guide']) require('../'+name+'.js')
const tracks = [linuxTrack,networkingTrack,ethicsTrack,osintTrack,forensicsTrack,caseTrack]
const titles = new Set()
require('../labs.js')
const list = tracks.flatMap(t=>t.modules).flatMap(m=>m.levels)

test('Six tracks of sixty distinct, fully specified activities',()=>{
  assert.equal(list.length,360)
  for(const t of tracks){
    assert.equal(t.modules.length,6)
    for(const m of t.modules){
      assert.equal(m.levels.length,10)
      for(const l of m.levels){
        assert(!titles.has(l.title), l.title)
        titles.add(l.title)
        for(const field of ['title','lesson','task','hint','explanation'])assert(l[field]?.trim(),l.title+' / '+field)
        const kinds=['commands','choices','answers','order','pairs'].filter(k=>Array.isArray(l[k]))
        assert.equal(kinds.length,1,l.title)
        const values=l[kinds[0]]
        assert(values.length && values.flat().every(v=>v.trim()), l.title)
        if(l.pairs){
          for(const ix of [0,1]) assert.equal(new Set(values.map(v=>v[ix])).size,values.length,l.title)
        }
        if(l.order || l.choices)assert.equal(new Set(values).size,values.length,l.title)
      }
    }
  }
})
test('Every terminal activity can be solved from its initial state',()=>{
  for(const m of tracks.flatMap(t=>t.modules)){
    for(const l of m.levels.filter(l=>l.commands)){
      const shell=createShell(m.files)
      l.commands.forEach((cmd,i)=>{
        assert.equal(l.check(shell,'clear',shell.run('clear'),i),false,l.title)
        const result=shell.run(cmd)
        assert(result.ok && l.check(shell,cmd,result,i), l.title+' / '+cmd+' / '+result.output)
      })
      for (const cmd of l.variants||[]) {
        const term=createShell(m.files)
        assert(l.check(term,cmd,term.run(cmd)),cmd)
      }
    }
  }
})
test('Dossier contents agree with lesson exhibits and simulated files',()=>{
  for(const m of caseTrack.modules) {
    const shell=createShell(m.files)
    for(const l of m.levels){
      assert.equal(l.evidence,m.files[l.source])
      assert.equal(shell.run('cat '+l.source).output,l.evidence)
    }
  }
})
test('Field guide includes the simulation help entries',()=>{
  assert(fieldGuide.length>=80)
  for (const [term,definition] of fieldGuide) {
    assert(term && definition && !/not found/i.test(definition))
  }
})
test('Archive Boolean logic, record fields, dates and missing coverage',()=>{
  const ids=(key,q)=>labTools.searchArchive(key,q).map(row=>row[0])
  assert.deepEqual(ids('A','"STONE PIER"'),['A1'])
  assert.deepEqual(ids('B','permits AND stone'),['B2','B5'])
  assert.deepEqual(ids('C','(pier OR landing) AND repair'),['C2'])
  assert.deepEqual(ids('D','pier AND repair NOT festival'),['D2'])
  assert.deepEqual(ids('E','publisher:"Pier Board" AND title:repair'),['E2'])
  assert.deepEqual(ids('F','published >= 2026-04-01 AND published < 2026-05-01'),['F2','F3'])
  assert.deepEqual(ids('G','"Landing Four" OR "Stone Pier"'),['G1','G2','G3'])
  assert.deepEqual(ids('H','"St0ne Pler" AND repair'),['H1'])
  assert.deepEqual(ids('J','("Landing Four" OR "Stone Pier") AND year:1995'),[])
  assert.throws(()=>ids('C','pier AND ('))
})
