(() => {

  const rows=[]
  const add=(track,entries)=>Object.entries(entries).forEach(([term,text])=>rows.push([term,text,track]))
  add(1,{
    'Linux':'An operating system family built around the Linux kernel, the software that manages hardware and running programs.',
    'Terminal':'A place to type commands and read the results. In Tracepath, the browser runs a small Linux simulation in memory.',
    'Shell':'The program that reads your command line. In `ls -a Documents`, the command is `ls`, the option is `-a` and `Documents` is the folder to list.',
    'Prompt':'Text the shell shows before your input. In `learner:~$` the name is learner and `~` stands for the home directory. Type only the part after `$`.',
    'Directory':'A folder. The root directory is `/`. Your home folder here is `/home/learner`. `.` means the current directory and `..` means its parent.',
    'Path':'An address for a file or folder. `/home/learner/logs` starts at the root. The relative path `logs` starts wherever you are now.',
    'Pipe':'The symbol `|` sends the output of the left command to the right one. Example: `cat welcome.txt | wc -l` counts the lines in a file.',
    'Redirection':'Use `>` to write output to a file, replacing existing contents. `>>` appends. `<` supplies a file as input. Practice on copies.',
    'Permissions':'Read, write and execute are abbreviated `rwx`. In a long listing, three groups of three describe owner, group and others. A dash means that permission is missing.',
    'Wildcard':'An unquoted `*` matches any number of characters in a filename and `?` matches one. For example, `ls logs/*.log` lists log files.'
  })
  const shell=createShell()
  for(const cmd of 'pwd ls cd tree whoami id groups uname date ps mkdir touch cp mv rm rmdir echo cat head tail wc find grep cut sort uniq tr file stat chmod sha256sum diff history clear help man'.split(' ')){
    const line=shell.run('help '+cmd).output.replace(/\s+/g,' ')
    rows.push([cmd,line,1])
  }
  add(2,{
    'Network':'Devices connected so that they can exchange messages. A LAN, or local area network, can work without the internet.',
    'Client and server':'A client requests something. A server responds. Your browser is a client when it requests a local page.',
    'IP address':'A number used to deliver packets to a network interface. IPv4 uses four numbers from 0 to 255. IPv6 addresses are longer and use hexadecimal digits.',
    'Loopback / localhost':'An address for this computer. The IPv4 loopback address `127.0.0.1` lets a browser reach a server on the same machine.',
    'Subnet':'A block of addresses with a shared prefix. The `/24` in `192.0.2.0/24` means the first 24 bits (three bytes) identify the network.',
    'Gateway':'The router a device normally sends packets to when the destination is outside its local network.',
    'MAC address':'An identifier used for delivery on a local link. It can change and is a weak basis for identifying a person.',
    'DNS':'The Domain Name System associates names with records, including IP addresses. A cached response can persist for its time to live (TTL).',
    'Port':'A number used with a transport protocol to deliver traffic to an application. An IP address and a port serve different roles.',
    'TCP':'A transport protocol that provides an ordered stream of bytes. It can retransmit missing data.',
    'UDP':'A transport protocol that sends separate messages without a built-in guarantee of arrival or ordering.',
    'HTTP and HTTPS':'HTTP describes requests and responses on the web. HTTPS uses TLS to protect the connection. Check status, time and content separately.',
    'Cache':'A temporary copy kept for reuse. A cache hit serves a saved entry. A miss requires another source.',
    'Latency and bandwidth':'Latency is time spent waiting for a message to travel. Bandwidth is the amount of data a link can carry per second.'
  })
  add(3,{
    'Ethical hacking':'Authorized security assessment under agreed rules. Tracepath uses fictional audit evidence to practice scope, controls, risk analysis and responsible reporting.',
    'Scope':'The written boundary of an approved review. Check who authorized it, permitted records, dates, methods and when to stop.',
    'Authentication':'Checking a claimed identity. Authorization then decides which actions that identity can take.',
    'Least privilege':'Give each role only the access it needs. Compare expected permissions to actual grants before recommending changes.',
    'Separation of duties':'A sensitive workflow may need independent accounts for submission and approval. Check both the policy and the recorded actions.',
    'Threat model':'A description of what needs protection, how it could be harmed and which safeguards reduce that risk.',
    'Risk':'Consider the likelihood of harm and the severity of its consequences together. Document assumptions and uncertainty.',
    'Audit trail':'A record of actions, times, resources and results. An account identifier alone does not identify the human who initiated an event.',
    'Remediation':'An approved change to reduce a risk. Record the initial finding and test the expected behavior after the change.'
  })
  add(4,{
    'OSINT':'Open-source intelligence draws on publicly available material to answer a specific question. Check permission, minimize personal data and document your reasoning. This course uses a fictional archive.',
    'Primary source':'An original record or direct observation relevant to a question. Check its origin, date, completeness and limitations.',
    'Provenance':'The origin and history of a record. Document who produced it, when it was collected and which transformations occurred.',
    'Corroboration':'Compare evidence with a genuinely independent source. Three articles quoting one press release are still one source family.',
    'Metadata':'Data describing a record, such as its size or creation time. It can be missing, changed or affected by software defaults.',
    'Observation and inference':'An observation is directly recorded, such as a sign visible in a photo. An inference is a conclusion drawn from observations, such as a likely location.',
    'Confidence':'Explain how strongly the evidence supports each claim. Include alternative explanations and the information that would change your assessment.'
  })
  add(5,{
    'Digital forensics':'Preserving and interpreting digital records to answer a defined question. Keep originals intact, analyze verified copies and record each step.',
    'Chain of custody':'The handling history of evidence. Include a unique item ID, who transferred and received it, when, why and how integrity was checked.',
    'Disk image':'A file or set of files representing captured storage data. Document the acquisition type and what the capture excludes.',
    'Hash / SHA-256':'A hash maps bytes to a digest. SHA-256 produces 256 bits, commonly shown as 64 hexadecimal digits. A matching trusted digest strongly supports byte equality. It does not establish authorship.',
    'Byte and bit':'A bit is one binary digit. Eight bits make a byte. Two hexadecimal digits can represent one byte, from 00 to FF.',
    'Timestamp':'A time recorded by a system. Check which event it represents, the time zone, precision and clock error before comparing it with another record.',
    'UTC':'Coordinated Universal Time is a shared reference. Subtract the signed zone offset from local time. For example, 10:30 at UTC+02:00 is 08:30 UTC.',
    'Clock drift':'A device clock may gradually gain or lose time. Document reference observations and uncertainty before applying any correction.',
    'Timeline':'Put events on a shared time scale, retaining raw values and source IDs. Sequence alone cannot establish cause.',
    'Reproducibility':'Provide enough detail for another authorized examiner to repeat the work, including source IDs, commands, settings, time corrections and caveats.'
  })
  globalThis.fieldGuide=rows.sort(([a],[b])=>a.localeCompare(b,'en'))

})()
