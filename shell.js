// A deliberately small, in-memory shell. No host filesystem, process or network calls.
(() => {
  'use strict'

  const HOME = '/home/learner'
  const LIMIT = 65536
  const HELP = {
    pwd: 'pwd                Print the path to the current directory.',
    ls: 'ls [-alh1] [path]  List names. -a includes hidden files, -l adds details.',
    cd: 'cd [path]          Move to a directory. ~ is home, .. is the parent, - goes back.',
    tree: 'tree [-a] [path]   Draw a folder and its contents.',
    whoami: 'whoami             Print your user name.',
    id: 'id                 Display user and group IDs.',
    groups: 'groups             List your groups.',
    uname: 'uname [-a]         Show the simulated operating system.',
    date: 'date [-u]          Show the fixed lab clock. -u selects UTC.',
    ps: 'ps [aux]           View a snapshot of simulated processes.',
    mkdir: 'mkdir [-p] path    Create folders. -p also creates missing parents.',
    touch: 'touch file         Create an empty file or update its modification time.',
    cp: 'cp source target   Copy a file to a new name or an existing folder.',
    mv: 'mv source target   Rename or move a file.',
    rm: 'rm file            Delete a practice file. No recursive removal.',
    rmdir: 'rmdir path         Remove an empty folder.',
    echo: 'echo [-n] text     Print text. -n skips the final newline.',
    cat: 'cat [-n] file...   Print file contents. -n adds line numbers.',
    head: 'head [-n N] file   Print the first N lines (default 10).',
    tail: 'tail [-n N] file   Print the last N lines (default 10).',
    wc: 'wc [-lwc] [file]   Count newlines, words or bytes.',
    find: 'find [path] [-type f|d] [-name "pattern"]  Search by type or name.',
    grep: 'grep [-Finvc] text [file]  Match literal text. -i ignores case, -n numbers,\n                         -v excludes, -c counts. Use quotes for spaces.',
    cut: 'cut -d "," -f 2    Extract a field by number (starts at 1, default delimiter is Tab).',
    sort: 'sort [-nru]        Sort lines. -n numeric, -r reverse, -u unique.',
    uniq: 'uniq [-c]          Merge adjacent equal lines. -c adds counts.',
    tr: 'tr from to         Replace characters. Example: tr a-z A-Z',
    file: 'file path          Describe a file or folder.',
    stat: 'stat path          Show file size, owner, permissions and time.',
    chmod: 'chmod mode file    Set a mode such as 640 or u+w, g-r, o-r, a+r.',
    sha256sum: 'sha256sum [-c] file...  Compute SHA-256 digests. -c verifies a list of digests.',
    diff: 'diff a b           Compare two text files. Differences appear with < and >.',
    history: 'history            Show the last 100 commands.',
    clear: 'clear              Clear the display and keep files intact.',
    help: 'help [command]     Show this list or details of one command.',
    man: 'man command        Read the short manual for a command.'
  }
  const GUIDE = [
    'Tracepath • offline Linux practice shell',
    'Explore    pwd  ls  cd  tree  find  file  stat',
    'Work       mkdir  touch  cp  mv  rm  rmdir  echo  chmod',
    'Read       cat  head  tail  grep  wc  cut  sort  uniq  tr',
    'Verify     sha256sum  diff',
    'System     whoami  id  groups  uname  date  ps',
    'Tools      history  clear  help  man',
    '',
    'Try ls, cat welcome.txt or help grep. Use | for pipes,',
    '> to write, >> to append and < to read. * and ? match names.',
    'This simulation cannot reach your computer or the internet.'
  ].join('\n')

  const fail = message => { throw Error(message) }
  const parent = path => path.substring(0, path.lastIndexOf('/')) || '/'
  const base = path => path.slice(path.lastIndexOf('/') + 1) || '/'
  const byteLength = text => new TextEncoder().encode(text).length
  const lines = text => text === '' ? [] : text.replace(/\n$/, '').split('\n')
  const printed = rows => rows.length ? rows.join('\n') + '\n' : ''
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
  const modeString = node => (node.dir ? 'd' : '-') + [...'rwxrwxrwx']
    .map((c, i) => (node.mode & (256 >> i)) ? c : '-').join('')

  // Linear-space wildcard matcher. User input never becomes executable code or a regular expression.
  function matches(pattern, text) {
    let p = 0, t = 0, star = -1, start = 0
    while (t < text.length) {
      if (pattern[p] === '*') { star = p++; start = t }
      else if (pattern[p] === '?' || pattern[p] === text[t]) { p++; t++ }
      else if (star !== -1) { p = star + 1; t = ++start }
      else return false
    }
    while (pattern[p] === '*') p++
    return p === pattern.length
  }

  // Synchronous SHA-256 over UTF-8 for small virtual files, including file:// sessions.
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]
  function sha256(text) {
    const bytes = new TextEncoder().encode(text)
    const block = new Uint8Array(64 * Math.ceil((bytes.length + 9) / 64))
    block.set(bytes)
    block[bytes.length] = 0x80
    const view = new DataView(block.buffer)
    view.setUint32(block.length - 4, bytes.length * 8)
    const hash = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19])
    const words = new Uint32Array(64)
    const rotate = (v, n) => (v >>> n) | (v << (32 - n))
    for (let offset = 0; offset < block.length; offset += 64) {
      let [a,b,c,d,e,f,g,h] = hash
      for (let i = 0; i < 64; i++) {
        if (i < 16) words[i] = view.getUint32(offset + i * 4)
        else {
          const x = words[i - 15], y = words[i - 2]
          const s0 = rotate(x,7) ^ rotate(x,18) ^ (x >>> 3)
          const s1 = rotate(y,17) ^ rotate(y,19) ^ (y >>> 10)
          words[i] = words[i-16] + s0 + words[i-7] + s1
        }
        const v = h + (rotate(e,6) ^ rotate(e,11) ^ rotate(e,25)) + ((e & f) ^ (~e & g)) + K[i] + words[i]
        const u = (rotate(a,2) ^ rotate(a,13) ^ rotate(a,22)) + ((a & b) ^ (a & c) ^ (b & c))
        h = g; g = f; f = e; e = (d + v) | 0; d = c; c = b; b = a; a = (v + u) | 0
      }
      ;[a,b,c,d,e,f,g,h].forEach((value, i) => { hash[i] += value })
    }
    return Array.from(hash, n => n.toString(16).padStart(8, '0')).join('')
  }

  function tokenize(line) {
    let word = '', started = false, quote = '', glob = false, tilde = false
    const tokens = []
    const push = () => {
      if (started) tokens.push({word, glob, tilde})
      started = glob = tilde = false
      word = ''
    }
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '\\' && quote !== "'") {
        if (++i >= line.length) fail('Add a character after the backslash.')
        word += line[i]
        started = true
      } else if (quote) {
        if (quote === c) quote = ''
        else word += c
      } else if (c === '"' || c === "'") {
        quote = c
        started = true
      } else if (/\s/.test(c)) push()
      else if ('|<>'.includes(c)) {
        push()
        if (c === '>' && line[i+1] === '>') { tokens.push({op:'>>'}); i++ }
        else tokens.push({op:c})
      } else {
        if ('&;'.includes(c)) fail('Run one command or pipeline at a time.')
        if (c === '*' || c === '?') glob = true
        if (!started && c === '~') tilde = true
        word += c
        started = true
      }
    }
    if (quote) fail('Close the matching quote, then try again.')
    push()
    return tokens
  }

  globalThis.traceHash = sha256
  globalThis.createShell = function createShell(caseFiles = {}) {
    const files = new Map()
    const history = []
    let cwd = HOME, previous = null
    const directory = (path, owner = 'learner') => files.set(path, {dir:true, owner, mode:0o755, text:''})
    const seed = (path, text, owner = 'learner', mode = 0o644) => files.set(path, {dir:false, owner, mode, text})
    for (const dir of ['/', '/home','/etc','/var','/var/log']) directory(dir, 'root')
    for (const dir of ['', '/Documents','/Downloads','/logs','/cases','/cases/dawn','/cases/dawn/archive']) directory(HOME + dir)
    seed('/etc/os-release', 'NAME="Tracepath Linux"\nVERSION="1.0 (Simulation)"\n', 'root')
    seed('/var/log/system.log', '06:00:00 Clock synchronized\n06:01:00 Backup complete\n', 'root')
    seed(HOME + '/welcome.txt', 'Welcome to Tracepath!\nUse ls to see files or help for commands.\nTry cat Documents/brief.txt next.\n')
    seed(HOME + '/.notes', 'A leading dot hides this name from a normal listing.\n')
    for (const [name, contents] of Object.entries(caseFiles)) {
      seed(HOME + '/' + name, contents + '\n', 'root', 0o444)
    }
    seed(HOME + '/Documents/brief.txt', 'Project Dawn\nCheck the archive jobs.\nWork on copies.\nRecord your findings.\n')
    seed(HOME + '/Documents/field notes.txt', 'All lab times are UTC.\nKeep observations separate from guesses.\n')
    seed(HOME + '/Documents/tags.txt', 'blue\ngreen\nblue\namber\nblue\namber\n')
    seed(HOME + '/Downloads/labels.csv', 'box,label\nA,cobalt\nB,amber\nC,green\n')
    seed(HOME + '/logs/jobs.log', printed([
      '08:00 INFO cedar started', '08:01 INFO birch started', '08:02 WARN cedar delay',
      '08:03 ERROR birch missing', '08:04 INFO maple started', '08:05 WARN cedar delay',
      '08:06 ERROR cedar timeout', '08:07 INFO birch retry', '08:08 INFO birch saved',
      '08:09 WARN maple delay', '08:10 ERROR cedar timeout', '08:11 INFO maple saved'
    ]))
    seed(HOME + '/logs/notes.log', 'Day shift\nAll times UTC\n')
    const dawn = HOME + '/cases/dawn/'
    seed(dawn + 'README.txt', 'Dawn / archive review\nAll times UTC on 12 May 2026.\nColumns: time,job,action,result\nA job is complete only after SAVE,OK.\n')
    seed(dawn + 'archive/expected.txt', 'A12\nB31\nC04\nD27\n')
    seed(dawn + 'archive/saved.txt', 'A12\nC04\nD27\n')
    seed(dawn + 'jobs.csv', printed([
      '06:00,A12,START,OK','06:01,B31,START,OK','06:02,A12,SAVE,OK','06:03,C04,START,OK',
      '06:04,B31,SAVE,ERROR','06:05,B31,RETRY,OK','06:06,C04,SAVE,OK','06:07,D27,START,OK',
      '06:08,B31,SAVE,ERROR','06:09,D27,SAVE,OK','06:10,B31,RETRY,OK','06:11,B31,SAVE,ERROR'
    ]))
    seed(dawn + 'SHA256SUMS', printed(['jobs.csv','archive/expected.txt','archive/saved.txt']
      .map(name => sha256(files.get(dawn + name).text) + '  ' + name)))

    function resolve(name) {
      const parts = name.startsWith('/') ? [] : cwd.split('/').filter(Boolean)
      for (const component of name.split('/')) {
        if (component === '..') parts.pop()
        else if (component && component !== '.') parts.push(component)
      }
      const path = '/' + parts.join('/')
      if (path.length > 512 || parts.length > 32) fail('Path exceeds lab limits.')
      return path
    }
    const expandHome = name => name.replace(/^~(?=\/|$)/, HOME)
    const children = path => [...files.keys()].filter(p => p !== '/' && parent(p) === path).sort(compare)
    function get(path, display = path) {
      const node = files.get(path)
      if (!node) fail(display + ': No such file or directory')
      return node
    }
    function read(name) {
      const node = get(resolve(name), name)
      if (node.dir) fail(name + ': Is a directory')
      if (!(node.mode & (node.owner === 'learner' ? 0o400 : 0o004))) fail(name + ': Permission denied')
      return node.text
    }
    function writable(path) {
      const folder = get(parent(path))
      if (!folder.dir) fail(parent(path) + ': Not a directory')
      if (folder.owner !== 'learner' || !(folder.mode & 0o200)) fail(path + ': Permission denied')
      if (!files.has(path) && files.size >= 512) fail('Lab full. Remove a file or reset the shell.')
    }
    function write(path, text, append = false) {
      writable(path)
      const old = files.get(path)
      if (old?.dir) fail(path + ': Is a directory')
      if (old && !(old.mode & 0o200)) fail(path + ': Permission denied')
      if (append && old) text = old.text + text
      if (byteLength(text) > LIMIT) fail('This lab limits files to 64 KiB.')
      seed(path, text, 'learner', old?.mode)
    }
    function expand(token) {
      const name = token.tilde ? expandHome(token.word) : token.word
      if (!token.glob) return [name]
      const prefix = name.slice(0, name.lastIndexOf('/') + 1)
      const pattern = name.slice(prefix.length)
      const found = children(resolve(prefix || '.')).map(base).filter(n =>
        (!n.startsWith('.') || pattern.startsWith('.')) && matches(pattern, n))
      return found.length ? found.map(n => prefix + n) : [name]
    }
    function parse(line) {
      const tokens = tokenize(line)
      const pipe = [[]]
      let input = null, output = null, append = false
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i]
        if (token.op === '|') {
          if (output !== null) fail('Place output redirection after the last command.')
          if (pipe.length >= 12) fail('This lab supports up to 12 pipeline stages.')
          pipe.push([])
        } else if (token.op) {
          const target = tokens[++i]
          if (!target || target.op || !target.word) fail('Add a filename after ' + token.op + '.')
          const paths = expand(target)
          if (paths.length !== 1) fail('Redirect to one file at a time.')
          if (token.op === '<') {
            if (pipe.length > 1 || input !== null) fail('Redirect input once, at the first command.')
            input = resolve(paths[0])
          } else {
            if (output !== null) fail('Redirect output once, at the last command.')
            output = resolve(paths[0])
            append = token.op === '>>'
          }
        } else {
          pipe.at(-1).push(...expand(token))
          if (pipe.at(-1).length > 512) fail('Too many arguments for this lab.')
        }
      }
      if (pipe.some(args => !args[0])) fail('Add a command on each side of the pipe.')
      return {pipe, input, output, append}
    }

    function execute(argv, stdin, trace, redirected) {
      const [cmd, ...raw] = argv
      if (!own(HELP, cmd)) fail(cmd + ': command not available in this lab. Type help for the list.')
      if (raw[0] === '--help') { trace.push(['help',cmd]); return HELP[cmd] + '\n' }
      const args = [], flags = new Set(), values = {}
      const allowed = {
        ls:'alh1', tree:'a', mkdir:'p', echo:'n', cat:'n', grep:'invcF',
        wc:'lwc', sort:'nru', uniq:'c', date:'u', uname:'a', sha256sum:'c'
      }
      const params = cmd === 'head' || cmd === 'tail' ? 'n' : cmd === 'cut' ? 'df' : ''
      let options = own(allowed,cmd) || !!params
      for (let i = 0; i < raw.length; i++) {
        const arg = raw[i]
        if (options && arg === '--') { options = false; continue }
        if (options && params === 'n' && /^-\d+$/.test(arg)) { values.n = arg.slice(1); continue }
        if (options && arg[0] === '-' && arg.length > 1 && !(cmd === 'echo' && arg !== '-n')) {
          for (let k = 1; k < arg.length; k++) {
            const flag = arg[k]
            if (params.includes(flag)) {
              values[flag] = arg.slice(k+1) || raw[++i]
              if (!values[flag]) fail(cmd + ': missing value for -' + flag)
              break
            }
            if (!(allowed[cmd] || '').includes(flag)) fail(cmd + ': unsupported flag -' + flag + '. Try help ' + cmd)
            flags.add(flag)
          }
        } else {
          args.push(arg)
          if (cmd === 'echo') options = false
        }
      }
      const has = f => flags.has(f)
      const need = (min, max = min) => {
        if (args.length < min || args.length > max || args.includes('') && cmd !== 'echo') fail('Usage: ' + HELP[cmd])
      }
      const noFiles = ['help','man','echo','tr','ps']
      const pathStart = ['chmod','grep'].includes(cmd) ? 1 : 0
      let normalized = noFiles.includes(cmd) || cmd === 'find' ? [...args] :
        args.map((a,i) => i < pathStart || a === '-' ? a : resolve(a))
      if (cmd === 'cd') normalized = [args[0] === '-' ? previous : resolve(args[0] || HOME)]
      if ((cmd === 'tree' || cmd === 'ls') && !args.length) normalized = [cwd]
      if (cmd === 'grep' && has('i')) normalized[0] = normalized[0]?.toLowerCase()
      const signature = [cmd, [...flags].filter(f => f !== 'F').sort().join(''), normalized, Object.entries(values).sort()]
      trace.push(signature)
      const source = paths => {
        if (!paths.length && stdin == null) fail(cmd + ': give a filename or pipe in some text.')
        if (!paths.length) return stdin
        let text = ''
        for (const path of paths) {
          text += path === '-' && stdin != null ? stdin : read(path)
          if (text.length > LIMIT) fail('Input too long. Try fewer files.')
        }
        return text
      }
      const [a,b] = args
      switch (cmd) {
        case 'help': case 'man':
          need(cmd === 'man' ? 1 : 0,1)
          if (a && !own(HELP, a)) fail('No manual for ' + a + '. Try help.')
          return (a ? HELP[a] : GUIDE) + '\n'
        case 'clear': need(0); return ''
        case 'history': need(0); return printed(history.map((line,i) => String(i+1).padStart(4) + '  ' + line))
        case 'pwd': need(0); return cwd + '\n'
        case 'whoami': need(0); return 'learner\n'
        case 'id': need(0); return 'uid=1000(learner) gid=1000(learner) groups=1000(learner),1001(analysts)\n'
        case 'groups': need(0); return 'learner analysts\n'
        case 'date': need(0); return 'Tue May 12 09:00:00 UTC 2026\n'
        case 'uname': need(0); return has('a') ? 'Linux tracepath 6.8.0-lab x86_64 GNU/Linux\n' : 'Linux\n'
        case 'ps':
          need(0,1)
          if (a && !['-ef','aux','-aux'].includes(a)) fail('Try ps or ps aux.')
          return 'USER       PID  COMMAND\nroot         1  init\nlearner    103  bash\nlearner    114  ps\n'
        case 'cd': {
          need(0,1)
          const target = normalized[0]
          if (!target) fail('cd: no previous directory')
          if (!get(target,a).dir) fail(a + ': Not a directory')
          previous = cwd
          cwd = target
          return a === '-' ? cwd + '\n' : ''
        }
        case 'ls': {
          const listing = []
          for (const path of normalized) {
            const dir = get(path).dir
            if (dir && normalized.length > 1) listing.push(path + ':')
            const items = dir ? children(path).map(p => [base(p),p]).filter(([n]) => has('a') || !n.startsWith('.')) : [[base(path),path]]
            if (dir && has('a')) items.unshift(['.',path],['..',parent(path)])
            const names = items.map(([name,p]) => {
              const node = get(p)
              if (!has('l')) return name
              const size = node.dir ? 4096 : byteLength(node.text)
              const label = has('h') && size >= 1024 ? (size/1024).toFixed(1) + 'K' : String(size)
              return modeString(node) + '  1 ' + node.owner.padEnd(7) + ' ' + node.owner.padEnd(7) + ' ' +
                label.padStart(5) + ' May 12 09:00 ' + name
            })
            if (names.length) listing.push(names.join(redirected || has('l') || has('1') ? '\n' : '  '))
          }
          return printed(listing)
        }
        case 'tree': {
          need(0,1)
          const out = [a || '.']
          function draw(path, prefix) {
            const names = children(path).filter(p => has('a') || !base(p).startsWith('.'))
            names.forEach((p,i) => {
              const last = i === names.length - 1
              out.push(prefix + (last ? '└── ' : '├── ') + base(p))
              if (get(p).dir) draw(p, prefix + (last ? '    ' : '│   '))
            })
          }
          if (!get(normalized[0]).dir) fail(a + ': Not a directory')
          draw(normalized[0],'')
          return printed(out)
        }
        case 'find': {
          let i = 0
          const start = a && !a.startsWith('-') ? args[i++].replace(/\/+$/,'') || '/' : '.'
          const path = resolve(start)
          let type = '', pattern = '*'
          while (i < args.length) {
            const opt = args[i++], value = args[i++]
            if (opt === '-name' && value) pattern = value
            else if (opt === '-type' && ['f','d'].includes(value)) type = value
            else fail('Usage: ' + HELP.find)
          }
          signature[2] = [path, type, pattern]
          const out = []
          function visit(p, label) {
            const dir = get(p).dir
            if ((!type || type === (dir ? 'd' : 'f')) && matches(pattern,base(p))) out.push(label)
            if (dir) for (const child of children(p)) visit(child, (label === '/' ? '' : label) + '/' + base(child))
          }
          visit(path,start)
          return printed(out)
        }
        case 'mkdir': case 'touch': case 'rm': case 'rmdir': {
          need(1,512)
          for (const path of normalized) {
            if (cmd === 'mkdir') {
              if (has('p')) {
                let current = ''
                for (const part of path.split('/').filter(Boolean)) {
                  current += '/' + part
                  if (!files.has(current)) { writable(current); directory(current) }
                  else if (!get(current).dir) fail(current + ': Not a directory')
                }
              } else {
                if (files.has(path)) fail(path + ': File exists')
                writable(path)
                directory(path)
              }
            } else if (cmd === 'touch') {
              writable(path)
              if (!files.has(path)) seed(path,'')
            } else {
              const node = get(path)
              writable(path)
              if (cmd === 'rm' && node.dir) fail(path + ': Is a directory')
              if (cmd === 'rmdir' && !node.dir) fail(path + ': Not a directory')
              if (node.dir && (children(path).length || path === cwd)) fail(path + ': Directory not empty or in use')
              files.delete(path)
            }
          }
          return ''
        }
        case 'cp': case 'mv': {
          need(2)
          const [src,dest] = normalized
          const target = files.get(dest)?.dir ? dest + '/' + base(src) : dest
          if (src === target) fail('Source and destination are the same file.')
          if (b.endsWith('/') && !files.get(dest)?.dir) fail(b + ': No such directory')
          const data = read(src)
          if (cmd === 'mv') writable(src)
          const existed = files.has(target)
          write(target, data)
          if (!existed || cmd === 'mv') get(target).mode = get(src).mode
          if (cmd === 'mv') files.delete(src)
          normalized[1] = target
          return ''
        }
        case 'echo':
          signature[2] = [args.join(' ')]
          return args.join(' ') + (has('n') ? '' : '\n')
        case 'cat': {
          const text = source(args)
          return has('n') ? printed(lines(text).map((row,i) => String(i+1).padStart(6) + '\t' + row)) : text
        }
        case 'head': case 'tail': {
          need(0,1)
          const count = Number(values.n || 10)
          if (!Number.isSafeInteger(count) || count < 0) fail('Use a nonnegative line count.')
          signature[3] = count
          const rows = lines(source(args))
          return count ? printed(cmd === 'head' ? rows.slice(0,count) : rows.slice(-count)) : ''
        }
        case 'wc': {
          const names = args.length ? args : [null]
          const total = [0,0,0]
          const row = (counts,name) => counts.filter((n,i) => !flags.size || has('lwc'[i])).join(' ') + (name ? ' ' + name : '')
          const out = names.map(name => {
            const text = name ? read(name) : source([])
            const counts = [(text.match(/\n/g) || []).length,(text.match(/\S+/g) || []).length,byteLength(text)]
            counts.forEach((n,i) => { total[i] += n })
            return row(counts,name)
          })
          if (names.length > 1) out.push(row(total,'total'))
          return printed(out)
        }
        case 'grep': {
          need(1,512)
          const pattern = has('i') ? a.toLowerCase() : a
          const out = []
          const names = args.length > 1 ? args.slice(1) : [null]
          let size = 0
          for (const name of names) {
            const prefix = names.length > 1 ? name + ':' : ''
            const rows = lines(name ? read(name) : source([]))
            let count = 0
            rows.forEach((row,i) => {
              const found = (has('i') ? row.toLowerCase() : row).includes(pattern)
              if (found === has('v')) return
              count++
              if (!has('c')) {
                const message = prefix + (has('n') ? (i+1) + ':' : '') + row
                size += message.length + 1
                if (size > LIMIT) fail('Too much output. Try a narrower filter.')
                out.push(message)
              }
            })
            if (has('c')) out.push(prefix + count)
          }
          return printed(out)
        }
        case 'cut': {
          const delim = values.d || '\t'
          if (delim.length !== 1 || !/^[1-9]\d*$/.test(values.f || '')) fail('Usage: ' + HELP.cut)
          return printed(lines(source(args)).map(row => row.includes(delim) ? row.split(delim)[Number(values.f)-1] || '' : row))
        }
        case 'sort': {
          const rows = lines(source(args))
          const numeric = s => parseFloat(s) || 0
          rows.sort((x,y) => ((has('n') ? numeric(x) - numeric(y) : 0) || compare(x,y)) * (has('r') ? -1 : 1))
          return printed(has('u') ? [...new Set(rows)] : rows)
        }
        case 'uniq': {
          need(0,1)
          const out = []
          const rows = lines(source(args))
          for (let i = 0; i < rows.length;) {
            const start = i++
            while (i < rows.length && rows[i] === rows[start]) i++
            out.push((has('c') ? String(i-start).padStart(7) + ' ' : '') + rows[start])
          }
          return printed(out)
        }
        case 'tr': {
          need(2)
          const alphabet = 'abcdefghijklmnopqrstuvwxyz'
          const range = s => s === 'a-z' || s === '[:lower:]' ? alphabet : s === 'A-Z' || s === '[:upper:]' ? alphabet.toUpperCase() : s
          const from = range(a), to = range(b)
          signature[2] = [from,to]
          return Array.from(source([]), c => from.includes(c) ? to[Math.min(from.indexOf(c),to.length-1)] : c).join('')
        }
        case 'file': case 'stat': {
          need(1,512)
          return printed(normalized.map((p,i) => {
            const node = get(p)
            const kind = node.dir ? 'directory' : !node.text ? 'empty' : /[^\x00-\x7F]/.test(node.text) ? 'UTF-8 text' : 'ASCII text'
            if (cmd === 'file') return args[i] + ': ' + kind
            return '  File: ' + args[i] + '\n  Size: ' + (node.dir ? 4096 : byteLength(node.text)) +
              ' bytes\nAccess: (0' + node.mode.toString(8).padStart(3,'0') + '/' + modeString(node) + ')  Owner: ' + node.owner +
              '\nModify: 2026-05-12 09:00:00 +0000'
          }))
        }
        case 'chmod': {
          need(2)
          const node = get(normalized[1])
          if (node.owner !== 'learner' || node.dir) fail('This lab only changes permissions on your own files.')
          if (/^0?[0-7]{3}$/.test(a)) node.mode = parseInt(a,8)
          else {
            const change = /^([ugoa]+)([+-])([rwx]+)$/.exec(a)
            if (!change) fail('Usage: ' + HELP.chmod)
            let bits = 0
            for (let i = 0; i < 3; i++) {
              if (!change[1].includes('a') && !change[1].includes('ugo'[i])) continue
              for (const perm of change[3]) bits |= 256 >> (i*3 + 'rwx'.indexOf(perm))
            }
            node.mode = change[2] === '+' ? node.mode | bits : node.mode & ~bits
          }
          normalized[0] = node.mode
          return ''
        }
        case 'sha256sum': {
          if (has('c')) {
            need(1)
            const entries = lines(read(a))
            if (!entries.length || entries.length > 128) fail('Expected 1–128 checksum entries.')
            return printed(entries.map(line => {
              const m = /^([a-f0-9]{64}) [ *](.+)$/i.exec(line)
              if (!m) fail('Invalid checksum list. Use sha256sum file > list first.')
              const same = sha256(read(m[2])) === m[1].toLowerCase()
              return m[2] + (same ? ': OK' : ': FAILED')
            }))
          }
          if (!args.length) return sha256(source([])) + '  -\n'
          return printed(args.map(name => sha256(read(name)) + '  ' + name))
        }
        case 'diff': {
          need(2)
          const x = lines(read(a)), y = lines(read(b))
          let i = 0
          while (i < x.length && x[i] === y[i]) i++
          let j = x.length, k = y.length
          while (j > i && k > i && x[j-1] === y[k-1]) { j--; k-- }
          const span = n => n === i ? String(i) : n === i+1 ? String(n) : (i+1) + ',' + n
          if (j === i && k === i) return ''
          return printed([span(j) + (j === i ? 'a' : k === i ? 'd' : 'c') + span(k),
            ...x.slice(i,j).map(row => '< ' + row), ...(j > i && k > i ? ['---'] : []), ...y.slice(i,k).map(row => '> ' + row)])
        }
      }
    }

    function run(line) {
      try {
        if (typeof line !== 'string' || line.length > 2048 || /[\0\r\n]/.test(line)) fail('Enter one line of up to 2048 characters.')
        line = line.trim()
        if (!line) return {ok:true, output:'', trace:[]}
        history.push(line)
        if (history.length > 100) history.shift()
        const {pipe,input,output,append} = parse(line)
        let text = input === null ? null : read(input)
        const trace = []
        for (const [index, argv] of pipe.entries()) {
          if (pipe.length > 1 && ['cd','mkdir','touch','rm','rmdir','mv','cp','chmod','clear'].includes(argv[0])) {
            fail('Run file changes and navigation separately from pipelines.')
          }
          text = execute(argv,text,trace,index + 1 < pipe.length || output !== null)
          if (text.length > LIMIT) fail('Too much output. Try fewer files.')
        }
        let writtenHash = null
        if (output !== null) {
          write(output,text,append)
          writtenHash = sha256(get(output).text)
          text = ''
        }
        return {
          ok:true, output:text.replace(/\n$/,''), trace, clear:trace[0][0] === 'clear',
          signature:JSON.stringify([trace,input,output,append]), writtenHash
        }
      } catch (e) { return {ok:false, output:e.message, trace:[]} }
    }
    function complete(line) {
      try {
        if (!line || line.length > 2048) return line
        const fragment = line.match(/(?:\\.|[^\\\s|<>])*$/)[0]
        const before = line.slice(0, line.length - fragment.length)
        const command = !before.trim() || before.trimEnd().endsWith('|') || /(?:help|man)\s+$/.test(before)
        let choices
        if (command) choices = Object.keys(HELP).filter(n => n.startsWith(fragment))
        else {
          const part = fragment.replace(/\\ /g,' ')
          const prefix = part.slice(0,part.lastIndexOf('/') + 1)
          const start = part.slice(prefix.length)
          choices = children(resolve(expandHome(prefix || '.'))).filter(p => base(p).startsWith(start) &&
            (!base(p).startsWith('.') || start.startsWith('.'))).map(p => (prefix + base(p)).replace(/ /g,'\\ ') + (get(p).dir ? '/' : ''))
        }
        if (!choices.length) return line
        let best = choices[0]
        for (const option of choices) while (!option.startsWith(best)) best = best.slice(0,-1)
        return before + best + (choices.length === 1 && !best.endsWith('/') ? ' ' : '')
      } catch { return line }
    }
    return {run, cwd:() => cwd, complete, history:() => history.slice()}
  }
})()
