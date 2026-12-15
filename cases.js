(() => {

  // Each dossier is shared by its ten levels and appears in the simulated shell.
  const cases=[]
  function caseFile(title,description,files,author){
    const levels=[]
    const ask=(source,title,lesson,task,activity,hint,explanation)=>{
      const evidence=files[source]
      if(!evidence)throw Error('Missing file '+source)
      if(activity.commands){
        const signatures = activity.variants.map(v=>createShell(files).run(v).signature)
        activity.check=(_shell,_line,result)=>result.ok && !!result.signature && signatures.includes(result.signature)
      }
      levels.push({title,lesson,task,source,evidence,...activity,hint,explanation})
    }
    author(ask)
    cases.push({title,description,files,levels})
  }
  const write=(...answers)=>({answers})
  const pick=(...choices)=>({choices})
  const match=(...pairs)=>({pairs})
  const order=(...order)=>({order})
  const lab=(command,...variants)=>({commands:[command],variants:[command,...variants]})
  caseFile('The night shift','A greenhouse missed its midnight temperature report. Find the first gap and explain what happened to the export.',{
    'shift.txt':`Glasshouse 7 · 6 June · all clocks UTC
Review copies of report files only.
Expected probes: A, B, C, D
Publish a report only with all four values.
One reading per probe is enough.`,
    'probes.csv':`time,probe,status,value
23:57,A,OK,19
23:58,B,OK,18
23:59,C,WAIT,-
00:00,D,OK,17
00:01,C,WAIT,-
00:02,B,OK,18
00:05,C,OK,19`,
    'publish.log':`00:00 run=64 distinct=3 HOLD
00:02 run=65 distinct=3 HOLD
00:06 run=66 distinct=4 SENT
00:08 run=66 receipt=R5`
  },q=>{
    q('shift.txt','Agree on an investigation boundary','Trace the missing report from its input to its receipt. Start by identifying which records the owner has allowed you to inspect.','Which action is within the stated scope?',pick('Compare the provided readings with the publication log','Adjust the thresholds on the live greenhouse','Collect the shift team’s private messages'),'Look at the second line.','The review covers copies of report records. Live changes and personal records fall outside it.')
    q('probes.csv','Filter the waiting readings','This lab starts in a folder containing a copy of each case record. The two commas around a status keep a text search inside that field.','Use grep to print rows containing `,WAIT,` in `probes.csv`.',lab('grep ,WAIT, probes.csv','grep WAIT probes.csv'),'The search term comes before the filename.','C appears twice. A pair of retries from one probe cannot establish a site-wide outage.')
    q('probes.csv','Separate missing from zero','A dash means the reading has no recorded value. Converting it to zero would distort any average calculated later.','Which probe had no successful result by midnight?',write('C','probe C'),'Follow the rows through 00:00 and look for OK.','Only C lacks an OK row by the deadline. D returned exactly at midnight.')
    q('probes.csv','Count records in a pipeline','A pipeline lets the next command count the lines selected by the first. Count all successes first, then check for duplicates.','Pipe `grep ,OK, probes.csv` to `wc -l`.',lab('grep ,OK, probes.csv | wc -l','grep OK probes.csv | wc -l'),'Use one vertical bar between the two commands.','There are five successful rows. B appears twice, so there are fewer than five successful probes.')
    q('probes.csv','Recover distinct probe IDs','The second field contains the probe ID. Extract that field only after removing rows without values.','Pipe the OK rows through `cut -d , -f 2` and `sort -u`.',lab('grep ,OK, probes.csv | cut -d , -f 2 | sort -u','grep OK probes.csv | cut -d , -f 2 | sort -u'),'Use grep on probes.csv, then cut, then sort.','The complete period contains four distinct successful IDs. The last success arrived after the deadline.')
    q('publish.log','Read the release gate','The publishing rule counts distinct probes. Compare run 65 with the repeated B in probes.csv under All case records.','Why did the second run hold?',pick('Only three distinct probes had reported','A fourth distinct probe must have arrived at 00:02','A receipt is required before a report can be sent'),'Count unique letters by 00:02.','A second B adds a row but cannot fill the gap left by C.')
    q('probes.csv','Cross a date boundary','For a span across midnight, add the minutes before midnight to the minutes after midnight. Use the first WAIT as the start.','How many minutes separate the first WAIT and C’s first OK?',write('6','6 min','6 minutes'),'Add the minute before midnight to the five after it.','The interval between observations is six minutes. The actual delay could have started earlier.')
    q('publish.log','Join a receipt to a run','Use a shared run number to link records from separate steps. A receipt identifies an acknowledgement.','Enter the receipt ID for the first sent report.',write('R5'),'Follow run 66 to the last line.','Run 66 was sent at 00:06 and acknowledged as R5 two minutes later.')
    q('publish.log','Map the greenhouse sequence','Inspect the other case records as well. Build the sequence from timestamped observations.','Order these events from earliest to latest.',order('C first enters WAIT','Run 65 holds','C records 19','Run 66 sends','Receipt R5 appears'),'The WAIT occurs before midnight.','The successful input precedes publication, which precedes the receipt.')
    q('shift.txt','Close the greenhouse report','Separate a condition that prevented publication from its underlying cause. These records provide no hardware diagnostics.','Choose the best finding.',pick('The gate held for missing C data. Run 66 sent after C returned.','A damaged probe permanently prevented publication.','The report was sent at midnight but lost in transit.'),'Check for both a late C reading and an actual send.','The gate and its recovery are documented. Identifying why C waited would require additional evidence.')
  })
  caseFile('The wrong timetable','An exhibition kiosk displayed yesterday’s timetable. Follow the request through a local cache and check what visitors actually saw.',{
    'policy.txt':`Pine Gallery · 14 Sep · UTC
Kiosk K uses cache C. Desk D goes directly to origin O.
C reuses a saved response for 600 seconds.
O publishes v8 at 09:00. Before that, v7 was current.
All times have been checked against one clock.`,
    'requests.log':`08:58 K C MISS v7 age=0
09:01 D O 200  v8 age=0
09:02 K C HIT  v7 age=240
09:07 K C HIT  v7 age=540
09:09 K C MISS v8 age=0`,
    'screens.txt':`09:04 K photo  sign=Blue Room  opens=10
09:04 D photo  sign=Blue Room  opens=11
v7 timetable   Blue Room opens at 10
v8 timetable   Blue Room opens at 11`
  },q=>{
    q('policy.txt','Model the two routes','A cache saves a response so a later reader can use a nearby copy. An origin is the server that publishes the content.','Match each label to its function.',match(['K','Reads through the cache'],['D','Reads from the origin directly'],['C','Stores a temporary copy'],['O','Publishes the schedule']),'Read the first two sentences closely.','Two devices can ask for the same schedule through different paths.')
    q('requests.log','Extract the cache hits','HIT means the cache had a usable entry. MISS means it needed to fetch a response. Inspect only the served copies.','Run grep on requests.log with the word `HIT`.',lab('grep HIT requests.log'),'Linux usually treats uppercase and lowercase as distinct.','Both hits served v7 while the desk saw v8.')
    q('requests.log','Rebuild insertion time','The age field is in seconds. Subtract a response’s age from its observation time to estimate when the cache stored it.','At 09:02 the age is 240 seconds. What was the insertion time, in HH:MM?',write('08:58','8:58','08:58 UTC'),'Convert 240 seconds to four minutes.','09:02 minus four minutes is 08:58. The earlier MISS supports that result.')
    q('policy.txt','Calculate the expiry boundary','Apply the specified lifetime to the 08:58 insertion from requests.log. The timer runs from insertion, even if the publisher releases a newer version.','At what time does the ten-minute lifetime end?',write('09:08','9:08','09:08 UTC'),'Add 600 seconds to 08:58.','The saved entry expires at 09:08. A later request can obtain the new version.')
    q('requests.log','Check remaining lifetime','At 09:07 this entry was still usable under the 600-second rule. Compute its remaining time.','How many seconds remained?',write('60','60 seconds','60s'),'Subtract the recorded age from 600.','The copy still had one minute of life even though a new timetable was available.')
    q('screens.txt','Verify displayed content','A delivery log describes the response sent. An independent screen record can show which version appeared to a visitor.','Which version matches K’s display at 09:04?',write('v7','7','version 7'),'Look at the opening hour, not just the room name.','The 10 o’clock opening matches v7. This photo supports the display claim at 09:04.')
    q('requests.log','Distinguish availability from freshness','An HTTP 200 indicates successful handling of a request. The version field tells you which content was returned.','Which line best challenges the claim that the origin was unavailable for the whole incident?',pick('09:01 D O 200 v8','09:02 K C HIT v7','09:07 K C HIT v7'),'Find a response directly from O.','O served v8 to D. A cache hit could have happened while O was down.')
    q('requests.log','Test the expiry model','A useful explanation predicts what happens after an entry expires. In this model the next request should obtain a fresh version.','Which observation supports that prediction?',pick('K fetched v8 at 09:09 on a MISS','D got v8 before the cache expired','K saw age 240 at 09:02'),'Look after the calculated 09:08 expiry.','The observed fetch is consistent with expiry. Other events, such as a manual refresh, could also cause a MISS.')
    q('screens.txt','Bound the claim about visitors','Two photos give point observations. Without interaction records you cannot count how many people used a screen.','What can you report from the photos alone?',pick('K and D showed different opening hours at 09:04','Every visitor read v7 until 09:09','K displayed v8 immediately after the final MISS'),'Keep the claim within the photographed moment.','Only the displayed difference at the recorded time is directly supported.')
    q('policy.txt','Verify a freshness improvement','A change proposal requires approval and a repeatable test. Use a training copy and preserve the baseline for comparison.','Order the steps of a controlled follow-up.',order('Record the current ten-minute behavior','Obtain approval for a shorter lifetime in a copy','Apply the approved setting to the copy','Compare both screens across the next test update'),'Establish what happens before the change.','A baseline, approval, controlled change and measured result make the recommendation testable.')
  })
  caseFile('The shared ledger','Audit a fictional community workshop’s file access. Compare its approved roles with an export of actual permissions and prepare a minimal report.',{
    'scope.txt':`Signed review W12 · 2 Apr · 12:00 UTC
Approved: supplied role table, grants, audit excerpts.
Excluded: member names and ledger contents.
Expected roles
reader   view
editor   view edit
lead     view edit approve
No role may approve its own edit.`,
    'grants.csv':`id,role,actions
R1,reader,view
R2,reader,view+edit
E3,editor,view+edit
L4,lead,view+edit+approve
L5,lead,view+edit+approve`,
    'audit.log':`11:01 R1 view    B3 ALLOW
11:05 R2 edit    B4 ALLOW
11:08 E3 edit    B5 ALLOW
11:10 L4 approve B5 ALLOW
11:11 L5 edit    B6 ALLOW
11:12 L5 approve B6 BLOCK`
  },q=>{
    q('scope.txt','Plan the workshop review','Grant tables show what an account can do. Audit logs record events. Use the least sensitive approved records that can answer the question.','Which pair lets you compare assigned actions against policy?',pick('The role table and grants export','The ledger contents and member names','The recipient list and edit history'),'Use only explicitly approved material.','The role table gives the rule and the export shows assigned actions. No member details are needed.')
    q('grants.csv','Isolate the reader group','Compare all rows in the same role to avoid treating one unusual account as the baseline.','Use grep to print reader rows from grants.csv.',lab('grep reader grants.csv','grep ,reader, grants.csv'),'Use lowercase reader as the search term.','R1 has view. R2 has an extra edit action.')
    q('grants.csv','Identify an excess grant','Compare the two reader rows with the signed table in scope.txt. A permission can exceed policy even if it has never been used.','Enter the account ID with an extra action.',write('R2'),'Only readers with view alone match the policy.','R2 can edit despite its reader role.')
    q('audit.log','Separate grant from use','Locate an action for the account you flagged. Check the result field before describing it as allowed.','Which object was the subject of R2’s allowed edit event?',write('B4'),'Read between edit and ALLOW.','B4 is named in the event. The record alone does not verify what changes persisted.')
    q('audit.log','Correlate two accounts','Separation of duties means a different account should approve the edit. Link the events by object ID.','Which account approved E3’s edit?',write('L4'),'Find the approval of B5.','L4 approved the B5 edit submitted by E3. This satisfies the account separation rule for that pair.')
    q('audit.log','Inspect a blocked action','A block can be evidence that a policy worked. The lead role includes approval rights but self-approval is restricted separately.','Which record shows this safeguard operating?',pick('L5 approve B6 BLOCK after L5 edited B6','L4 approve B5 ALLOW after E3 edited B5','R1 view B3 ALLOW'),'Match an editor to the same approver.','L5 attempted both actions on B6. The second action was blocked.')
    q('audit.log','Count accepted edits','A count of edit events includes both expected and unexpected roles. Filter by action and outcome before counting.','Count allowed edit rows using `grep edit`, `grep ALLOW` and `wc -l` in a pipeline.',lab('grep edit audit.log | grep ALLOW | wc -l','grep ALLOW audit.log | grep edit | wc -l'),'Start with grep edit audit.log.','Three edit events were allowed. Only R2 is out of line with the role table.')
    q('scope.txt','Write a minimal finding','The review needs a traceable reference, expected behavior and observed difference. Use account IDs and event times.','Which evidence belongs in the finding?',pick('W12 reader rule, R2 grant and 11:05 event','Member biography and the contents of B4','A claim that all lead approvals were improper'),'Respect the exclusions and retain a verifiable reference.','The reviewer can reproduce the finding from the supplied records.')
    q('grants.csv','Specify a narrow change','A useful repair restores the intended behavior and preserves legitimate uses. Recommend changes to the responsible owner.','Which proposed change addresses the observed mismatch?',pick('Have the owner remove edit from R2 while retaining view','Give every reader the R2 actions','Remove all workshop access from all roles'),'Compare R2 with R1.','The smallest correction makes both reader grants match the policy.')
    q('scope.txt','Design the retest matrix','Use a controlled copy and test both permitted and restricted actions. Check exceptions to the role table separately.','Match each test to its expected result.',match(['R2 views','Reader action allowed'],['R2 edits','Blocked by role'],['L5 approves its own edit','Blocked by separation rule'],['L4 approves E3’s edit','Different lead approver allowed']),'Check the no-self-approval rule last.','Positive and negative cases help detect a repair that blocks too much or too little.')
  })


  caseFile('The festival photograph','A caption claims a photo shows a new festival stage. Verify the location and date using a fictional poster archive and map.',{
    'caption.txt':`Post P9 · published 12 Aug 2026 at 15:00 local
"Today at the new East Lawn stage!"
Photo corners: striped tower left, footbridge right.
Banner text: MOSS 25. Trees are behind the stage.
Reshares P10 and P11 both cite P9.`,
    'park.map':`North ↑                Each cell spans 40 m
        A          B          C          D
1       Trees      Trees      Trees      Trees
2       Tower      Old Lawn   Bridge     East Lawn
3       Pool       Path       Café       Bus stop
4       Path       South gate Path       Pond

Camera faces north from directly south of the stage.
This sketch includes all towers and bridges.`,
    'catalog.txt':`Curated collection · immutable accession log
K7  added 12 Aug 2025  image digest H8  MOSS 25
J4  added 12 Aug 2026  image digest F6  MOSS 26
P9  attached file      image digest H8
H8 and F6 stand for distinct complete file hashes.
Calendar: MOSS 25 used Old Lawn. MOSS 26 used East Lawn.`
  },q=>{
    q('caption.txt','Split the festival claim','A caption can be accurate about the event but wrong about location or date. Break it into parts that the archive can test.','Which question is testable with these materials?',pick('Does the scene fit East Lawn on 12 Aug 2026?','Who was in the photographer’s group?','Why did the author post the image?'),'Restrict the question to visible landmarks and dated records.','The map and archive can test place and chronology. Intent and identity are outside this inquiry.')
    q('caption.txt','Trace the repost chain','A repost repeats the original account. Count independent origins for the caption within this file.','How many independent origins are represented by P9, P10 and P11?',write('1','one'),'Follow the references back to their source.','Both reshares depend on P9. Popularity adds no new observation.')
    q('park.map','Orient the camera','When facing north, west is to your left and east to your right. Use that orientation to place the landmarks around the stage.','The tower is left of the stage. In which compass direction is it from the stage?',write('west','w'),'Look toward the top of the map.','The tower should be west of the stage and the bridge east of it.')
    q('park.map','Intersect two sight lines','On this schematic the objects across the photographed row appear in their map order. Find a lawn between the two landmarks.','Give the map cell of the matching stage.',write('B2','2B','B 2'),'Compare A2 and C2.','Old Lawn at B2 has the tower on its west and the bridge on its east. Both landmarks would lie west of East Lawn.')
    q('park.map','Estimate the distance error','Measure from the center of the inferred cell to the center of the captioned cell. Use the scale in the map header.','How far apart are the two lawns in meters?',write('80','80 m','80m','80 meters','80 metres'),'B to D spans two cell widths.','Two intervals of 40 m give 80 m on this fictional grid.')
    q('catalog.txt','Locate the identical archive file','Match the complete digest represented by each label. A file hash can identify a byte-for-byte match even if a caption was changed elsewhere.','Which accession ID matches the P9 attachment?',write('K7'),'Find the other H8 entry.','K7 and P9 carry the same digest. The external wording can still differ.')
    q('catalog.txt','Set a latest possible date','The immutable log proves the file already existed by its accession date. The shutter could have been pressed earlier.','Which date is the strongest upper bound on creation, in YYYY-MM-DD?',write('2025-08-12','12 Aug 2025','12 August 2025'),'Use K7’s accession, not the repost date.','The file was available by 12 August 2025. That contradicts a new capture in August 2026.')
    q('catalog.txt','Classify each clue','A source can be strong evidence for one proposition and weak for another. Give each record a narrow role.','Match each record to the claim it most directly supports.',match(['Map geometry','Likely site'],['Accession K7','File existed by a date'],['MOSS 25 calendar','Assigned event venue'],['P9 timestamp','Time of publication']),'Publication and prior existence need separate records.','The four sources answer different questions. None establishes the author’s intent.')
    q('caption.txt','Test an innocent explanation','Once a mismatch is established, keep plausible explanations separate from conclusions. An old illustration could have been reused with a current caption.','Which conclusion still requires additional evidence?',pick('The author intended to mislead viewers','The visible banner reads MOSS 25','The caption names East Lawn'),'Choose a statement about a motive.','The discrepancy is observable. Motive cannot be inferred from these records alone.')
    q('catalog.txt','Publish a precise correction','Use the independent archive date and the map inference together. State which part is directly established.','Choose the most defensible public correction.',pick('The file already existed in 2025 and the landmarks fit Old Lawn.','K7 proves the exact time and photographer of the original exposure.','The two reshares confirm the photo was captured on East Lawn in 2026.'),'Prior availability is stronger than an exact capture date.','The dated match contradicts the recency claim. Landmark order and the calendar support the older venue.')
  })
  caseFile('The two archives','A museum has two similar exports. Check their integrity, normalize the clocks and identify the copy suitable for review.',{
    'custody.txt':`Museum · sealed source S · custodian Ara
08:00 UTC Ara seals S. Acquisition hash label Q5.
08:05 UTC Ara gives S to Bo. Both sign.
08:12 UTC Bo makes review copies A and B.
08:20 UTC Bo seals S again. Both copies retained.
All entries refer to the same date.`,
    'checks.txt':`Labels represent complete SHA-256 results.
S at intake     Q5   2048 bytes
A at review     Q5   2048 bytes
B at review     Q6   2048 bytes
S after review  Q5   2048 bytes
A and B carry the same display name: index.bin`,
    'work.log':`Workstation clock = UTC + 02:00, plus 3 min fast
10:15 copy S to A and B
10:18 B opened by export tool
10:20 B write completed
10:22 A and B verified
10:23 source sealed`
  },q=>{
    q('custody.txt','Follow a signed handover','An evidence custodian holds a source and records its transfers. Determine responsibility at a particular point in the handling log.','Who held the source at 08:10 UTC?',write('Bo'),'Use the last signed transfer before 08:10.','Bo received the sealed source at 08:05. The log shows no further transfer by 08:10.')
    q('checks.txt','Discard misleading identifiers','Names and byte lengths help organize files. Equal lengths do not establish identical bytes. Compare the verified SHA-256 labels.','Which review copy currently matches S?',write('A','copy A'),'Find the copy with label Q5.','A matches both checks of S. B has the same name and size but a different digest.')
    q('checks.txt','Preserve a divergent copy','An unexpected digest is a finding in its own right. Preserve both states and handle the mismatched copy separately from the verified working copy.','Which step keeps the discrepancy reviewable?',pick('Label and retain B separately with its observed digest','Overwrite B with a new copy of A','Discard the results because the sizes match'),'Keep enough evidence to explain the difference later.','Retaining B allows an authorized reviewer to investigate why its bytes differ.')
    q('work.log','Correct two clock offsets','The workstation adds two hours for its zone and three extra minutes for drift. Subtract both offsets to recover UTC.','What is the UTC time of B being opened? Use HH:MM.',write('08:15','8:15','08:15 UTC'),'Subtract 03 minutes from 10:18, then two hours.','10:18 becomes 08:15 UTC. The same correction aligns the copy event with custody at 08:12.')
    q('work.log','Measure the write interval','Calculate the elapsed time from the B write completion to verification. A constant clock offset cancels in this subtraction.','How many minutes elapsed?',write('2','2 minutes','2 min'),'Use 10:20 and 10:22.','Verification followed the write by two minutes.')
    q('work.log','Build a time-ordered reconstruction','Combine the corrected workstation times with the UTC custody times. Preserve the original timestamps separately.','Sort these observations.',order('Both custodians sign the transfer','Review copies created','B opened by the tool','B write completed','Review copies verified','S sealed again'),'Corrected verification is at 08:19.','The corrected events fit inside Bo’s custody interval, with verification one minute before resealing.')
    q('work.log','Find the lines about copy B','A line number lets another reviewer locate the observation in the same file. Search on the capital letter shown in the extract.','Run `grep -n` for `B` in work.log.',lab('grep -n B work.log'),'Place -n before B. It adds the original line numbers.','The result preserves references to copy, open, write and verification events. A match does not prove a change.')
    q('checks.txt','Check the original twice','Matching checks at two times give evidence of integrity at those points. Think carefully about the gap between measurements.','Which statement is supported?',pick('S produced Q5 at intake and after review','S could never have been accessed during review','B necessarily had digest Q5 when created'),'Restrict the answer to measured states.','The checks support continuity at the endpoints. The creation-time digest of B was never supplied.')
    q('work.log','Question the causal explanation','A write followed by a mismatch suggests a hypothesis. To test whether the write changed a matching copy, look for a measurement before the write.','Which missing record would help most?',pick('A verified hash of B immediately after it was copied','A second copy of the display name','The color of the museum’s storage labels'),'Establish a baseline for B.','A matching digest before the write would narrow the interval of change. The current evidence cannot exclude an earlier copy problem.')
    q('custody.txt','Prepare the museum handoff','Reproducibility includes the identity of the working copy, the clock adjustment and unresolved observations.','Match each report field to its entry.',match(['Verified working copy','A with Q5'],['Exception retained','B with Q6'],['Clock correction','Subtract 123 minutes'],['Evidence transfer','08:05 UTC to Bo']),'Review all three files and express two hours as 120 minutes.','A reviewer can now identify the verified copy, account for the exception and repeat the timeline conversion.')
  })
  caseFile('The missing bulletin','A storm notice reached some signs late. Reconcile the public account with the signed package, delivery log and independent observations.',{
    'public.txt':`Claim Q · 9 Nov · 17:10 local (UTC + 01:00)
"No sign received the storm bulletin for twenty minutes."
Post R repeats Q. Paper S quotes R.
Witness log W is independent of Q.
Scheduled release: 16:00 UTC. All records 9 Nov.`,
    'release.txt':`Delivery contract · copy review only
Bulletin V4 replaces V3, valid from 16:00 UTC.
Signed manifest verified for V4. Digest label M9.
A sign is current only after it displays V4.
Target: all three signs current by 16:05 UTC.`,
    'delivery.csv':`utc,sign,event,version,digest
16:00,A,RECEIVE,V4,M9
16:01,B,RECEIVE,V4,M9
16:02,A,DISPLAY,V4,M9
16:03,C,RECEIVE,V4,N2
16:04,C,REJECT,V4,N2
16:08,B,DISPLAY,V4,M9
16:12,C,RECEIVE,V4,M9
16:13,C,DISPLAY,V4,M9`,
    'witness.txt':`W · Clock verified · UTC + 01:00
17:04 A reads V4
17:04 B reads V3
17:06 C reads V3
17:09 B reads V4
17:14 C reads V4
No continuous footage or traffic counts available.`
  },q=>{
    q('public.txt','Set up the final inquiry','Translate the headline into two testable questions. Check receipt separately from display and compare both with the time window.','Which observation would disprove the literal claim?',pick('A single sign received the correct bulletin before 16:20 UTC','Several accounts repeated the claim','One sign displayed V3 for six minutes'),'A universal negative is contradicted by one verified counterexample.','One early receipt refutes the blanket statement. It cannot establish whether every sign met its display target.')
    q('public.txt','Evaluate independent observations','Follow citations back to their origins. Count Q and its derivatives as one family. Treat W as a separate observation source.','How many independent source families do Q, R, S and W represent?',write('2','two'),'Follow S to R and R to Q.','The chain traces to Q, while W supplies a second perspective. The delivery log will provide another line of evidence.')
    q('delivery.csv','Extract the display trail','Build a reproducible extract before interpreting the rows. Preserve the original file by writing to a new path in the practice folder.','Save `grep -n DISPLAY delivery.csv` to `display.txt` using redirection.',lab('grep -n DISPLAY delivery.csv > display.txt'),'Place > display.txt after the command.','The extract has one display event per sign with its original source line. The input file stays unchanged.')
    q('delivery.csv','Validate the anomalous delivery','The signed manifest identifies M9 as the expected digest. Check the exceptional delivery against the next event for the same sign.','Enter the digest label on the rejected delivery.',write('N2'),'Look at C’s first two rows.','C received N2 at 16:03 and logged a rejection at 16:04. The reason for the different bytes is unknown.')
    q('witness.txt','Align an independent observation','W’s clock runs one hour ahead of UTC because of its time zone. Correlate the first observed V4 on B with the corresponding display log event.','How many minutes after B’s logged V4 display did W first record it?',write('1','one','1 min','1 minute'),'Compare the converted 17:09 observation with 16:08 UTC.','W saw V4 one minute after the display event. Both records are consistent with the update.')
    q('delivery.csv','Measure compliance per sign','The contract specifies display by 16:05 UTC. Subtract the target from each actual display time, keeping early and late separate.','Match the signs to their target results.',match(['A','3 minutes early'],['B','3 minutes late'],['C','8 minutes late']),'Ignore RECEIVE and REJECT rows for this calculation.','Only A was on time. The final recorded transition was eight minutes beyond the target.')
    q('delivery.csv','Calculate the retry interval','For sign C, measure from the first rejection to successful receipt of the expected package. Keep the later display delay separate.','How many minutes elapsed from rejection to receipt of M9?',write('8','8 minutes','8 min'),'Use the C records at 16:04 and 16:12.','Eight minutes passed before receipt of M9. The display event followed another minute later.')
    q('witness.txt','Reconstruct the public experience','Define a timeline using both device events and independent observations. Convert every timestamp to UTC before comparing.','Order the observations from earliest to latest.',order('A receives M9','W sees A on V4','B displays V4','C receives M9','W sees C on V4'),'W’s two relevant times become 16:04 and 16:14 UTC.','The records agree on the sequence. W provides snapshots, so the number of affected viewers remains unknown.')
    q('release.txt','Assess competing explanations','One explanation is that no sign received anything. Another is that delivery and display varied by sign. Consider the signed manifest and the independent snapshots.','Which conclusion survives both checks?',pick('A updated promptly. B and C missed the display target.','The M9 package never reached a sign.','All three displays switched together when C retried.'),'Check A’s early M9 event against W’s first observation.','A is a counterexample to the public claim. B had a display delay and C had a rejected delivery before its retry.')
    q('public.txt','Sign off the final report','Use your notebook to draft a three-sentence finding with a record reference, the scale of the delay and one limitation. Keep the report within the review authorization.','Choose the summary that a reviewer can reproduce.',pick('A received V4 at 16:00 UTC. Two signs missed 16:05 and all logged V4 by 16:13. The cause of N2 remains open.','Nobody received a notice until 16:20. Three published accounts independently verify this.','The delivery difference proves deliberate interference. No one saw a stale sign after release.'),'Check each clause against the evidence and remove unsupported intent.','You reconciled a public claim, a signed manifest, a delivery record and witness times. Preserve the cited extracts and record the limits alongside the conclusion.')
  })
  globalThis.caseTrack={title:'Case Files',description:'Bring your skills together in six investigations, from a delayed sensor report to a disputed storm bulletin.',modules:cases}

})()
