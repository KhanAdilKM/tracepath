'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
require('../shell.js')
require('../linux.js')
const {createShell,linuxTrack} = globalThis
const levels = linuxTrack.modules.flatMap(m => m.levels)
const run = (shell,line) => {
  const result = shell.run(line)
  assert.equal(result.ok, true, line + ' → ' + result.output)
  return result.output
}

test('six modules contain 60 distinct levels with one exercise format each', () => {
  assert.equal(linuxTrack.modules.length,6)
  assert.ok(linuxTrack.modules.every(m => m.levels.length === 10))
  assert.equal(new Set(levels.map(l => l.title)).size,60)
  for (const level of levels) {
    for (const field of ['title','lesson','task','hint','explanation']) assert.ok(level[field]?.trim(),field)
    assert.equal([level.commands,level.answers,level.choices].filter(Boolean).length,1)
    if (level.choices) assert.equal(new Set(level.choices).size,4)
    else assert.equal(level.commands.length,level.steps.length)
  }
})

test('every reference command passes its step, unrelated and invalid inputs fail', () => {
  let count = 0
  for (const level of levels.filter(l => l.commands)) {
    const sh = createShell()
    level.commands.forEach((command,i) => {
      for (const irrelevant of ['','missing_command','help','echo hello']) {
        assert.equal(level.check(sh,irrelevant,sh.run(irrelevant),i),false,level.title + ' accepted ' + irrelevant)
      }
      const result = sh.run(command)
      assert.ok(result.ok && level.check(sh,command,result,i),level.title + ' → ' + command + ' → ' + result.output)
      count++
    })
  }
  assert.ok(count >= 85)
})

test('equivalent spellings work, but echoing an answer or omitting an operation fails', () => {
  function accepts(number,line) {
    const sh = createShell()
    return levels[number-1].check(sh,line,sh.run(line),0)
  }
  for (const [n,line] of [[1,'  pwd  '],[2,'ls ./'],[3,'cd ~/Documents/'],[3,'cd /home/learner/Documents'],
    [7,'ls -la'],[16,'cat Documents/field\\ notes.txt'],[24,'head -3 ./logs/jobs.log'],
    [28,'grep -n -i WARN logs/jobs.log'],[30,'find cases -name "*.txt" -type f'],
    [33,"cut -f3 -d' ' logs/jobs.log"],[35,'sort -u Documents/tags.txt']]) {
    assert.ok(accepts(n,line),line)
  }
  for (const [n,line] of [[1,'echo /home/learner'],[2,'ls logs'],[3,'cd Downloads'],[7,'ls'],
    [8,'cat .notes'],[24,'head -2 logs/jobs.log'],[27,'grep WARN logs/jobs.log'],
    [28,'grep -i warn logs/jobs.log'],[32,'echo 3'],[33,"cut -f2 -d' ' logs/jobs.log"],
    [40,'grep ERROR logs/jobs.log | cut -d " " -f 3 | sort | uniq -c']]) {
    assert.equal(accepts(n,line),false,line)
  }
  const sh = createShell()
  run(sh,'echo Unexpected > journal.txt')
  assert.equal(levels[17].check(sh,'echo Reviewed >> journal.txt',sh.run('echo Reviewed >> journal.txt'),1),false)
})

test('navigation, tab completion, history, and independent fresh shells', () => {
  const sh = createShell()
  assert.equal(sh.cwd(),'/home/learner')
  assert.equal(sh.complete('pw'),'pwd ')
  assert.equal(sh.complete('cd Doc'),'cd Documents/')
  assert.equal(sh.complete('cat Documents/f'),'cat Documents/field\\ notes.txt ')
  assert.equal(sh.complete('cat no_match'),'cat no_match')
  assert.equal(sh.complete('cat welcome.txt | gre'),'cat welcome.txt | grep ')
  assert.equal(run(sh,'cat Documents/field\\ notes.txt'),run(sh,"cat 'Documents/field notes.txt'"))
  run(sh,'cd Documents')
  run(sh,'cd ../logs')
  assert.equal(run(sh,'cd -'),'/home/learner/Documents')
  run(sh,'cd')
  run(sh,'mkdir -p work/one')
  run(sh,'touch work/one/mine.txt')
  assert.match(run(sh,'tree work'),/mine\.txt/)
  assert.equal(createShell().run('cat work/one/mine.txt').ok,false)
  assert.equal(sh.run('clear').clear,true)
  assert.equal(sh.history().at(-1),'clear')
  const history = sh.history()
  history.length = 0
  assert.ok(sh.history().length > 0)
  assert.ok(run(sh,'history').includes('mkdir -p work/one'))
})

test('pipes, redirections, field extraction, byte counts and quoting', () => {
  const sh = createShell()
  assert.equal(run(sh,'ls | wc -l'),'5')
  assert.equal(run(sh,'grep ERROR logs/jobs.log | cut -d " " -f 3 | sort | uniq -c'),'      1 birch\n      2 cedar')
  assert.equal(run(sh,'grep -v INFO logs/jobs.log | wc -l'),'6')
  assert.equal(run(sh,'cat < Documents/tags.txt | sort -u'),'amber\nblue\ngreen')
  assert.equal(run(sh,'grep -in warn logs/jobs.log | head -n1'),'3:08:02 WARN cedar delay')
  assert.equal(run(sh,'find cases -type f -name "*.txt" | wc -l'),'3')
  assert.equal(run(sh,'echo "a > b | c" > note.txt'),'')
  run(sh,'echo café >> note.txt')
  assert.equal(run(sh,'cat note.txt'),'a > b | c\ncafé')
  assert.equal(run(sh,'wc -l < note.txt'),'2')
  assert.equal(run(sh,'echo -n café | wc -c'),'5')
  run(sh,'echo Done > note.txt')
  assert.equal(run(sh,'cat note.txt'),'Done')
  assert.equal(run(sh,'echo Blue | tr A-Z a-z'),'blue')
})

test('permissions and directory safety rules leave unrelated files unchanged', () => {
  const sh = createShell()
  const original = run(sh,'cat welcome.txt')
  run(sh,'cp welcome.txt working')
  run(sh,'chmod u-w working')
  assert.match(run(sh,'ls -l working'),/^-r--r--r--/)
  assert.equal(sh.run('echo Other > working').ok,false)
  assert.equal(run(sh,'cat working'),original)
  run(sh,'chmod 600 working')
  assert.match(run(sh,'ls -l working'),/^-rw-------/)
  run(sh,'echo Other > working')
  run(sh,'mv working draft')
  assert.equal(sh.run('cat working').ok,false)
  assert.equal(run(sh,'cat draft'),'Other')
  run(sh,'rm draft')
  assert.equal(run(sh,'cat welcome.txt'),original)
  for (const line of ['rm Documents','rmdir Documents','rm /etc/os-release','echo no > /tmp.txt','chmod 777 /etc/os-release']) {
    assert.equal(sh.run(line).ok,false,line)
  }
})

test('SHA-256 matches standard test vectors, including UTF-8 and multiple blocks', () => {
  const sh = createShell()
  for (const text of ['','abc','a'.repeat(55),'a'.repeat(56),'a'.repeat(64),'Rivière — 日'.repeat(30)]) {
    const out = run(sh,'echo -n "' + text + '" | sha256sum')
    assert.equal(out,createHash('sha256').update(text).digest('hex') + '  -')
  }
  run(sh,'cp welcome.txt working.txt')
  run(sh,'sha256sum working.txt > before.sha')
  assert.equal(run(sh,'sha256sum -c before.sha'),'working.txt: OK')
  run(sh,'echo Reviewed >> working.txt')
  assert.equal(run(sh,'sha256sum -c before.sha'),'working.txt: FAILED')
  assert.equal(run(sh,'diff welcome.txt working.txt'),'3a4\n> Reviewed')
})

test('Dawn claims are reproducible from the simulated files', () => {
  const sh = createShell()
  run(sh,'cd cases/dawn')
  assert.equal(run(sh,'sha256sum -c SHA256SUMS'),'jobs.csv: OK\narchive/expected.txt: OK\narchive/saved.txt: OK')
  assert.equal(run(sh,'diff archive/expected.txt archive/saved.txt'),'2d1\n< B31')
  assert.equal(run(sh,'grep ",B31,SAVE,ERROR" jobs.csv | cut -d, -f1'),'06:04\n06:08\n06:11')
  run(sh,'grep "SAVE,OK" jobs.csv | cut -d, -f2 | sort -u > ~/observed.txt')
  assert.equal(run(sh,'diff ~/observed.txt archive/saved.txt'),'')
})

test('invalid syntax, unknown commands and excessive input fail gracefully', () => {
  const sh = createShell()
  for (const line of ['missing','constructor','toString','__proto__','cat "oops','pwd && ls','ls |','| ls','ls >',
    'ls > one > two','pwd | cd Documents','cat absent','ls -Q','echo 1\npwd','a'.repeat(2049),'cat ' + '../'.repeat(700)]) {
    const result = sh.run(line)
    assert.equal(result.ok,false,line)
    assert.ok(result.output)
  }
  assert.equal(sh.cwd(),'/home/learner')
  assert.equal(run(sh,'echo "<sample>"'),'<sample>')
})
