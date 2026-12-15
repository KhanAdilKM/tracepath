# Tracepath

[Open Tracepath on GitHub Pages](https://khanadilkm.github.io/tracepath/) · [Download the offline ZIP](https://github.com/KhanAdilKM/tracepath/archive/refs/heads/main.zip)

Tracepath is a self-contained course for a first-time computer user. Its 360 levels use a simulated Linux terminal, a searchable public archive and fictional case records. You can complete the whole course without internet access or an account.

## Start online

Open the site and choose **Start learning**. No GitHub login is required. For fully offline use, download the ZIP and follow the steps below.

## Start offline

1. Extract the whole folder if you received a ZIP.
2. On Windows, double-click **Start Tracepath.cmd**. With Node.js installed, it launches a local server and opens [Tracepath](http://localhost:4178/). Keep the server window running. Press Ctrl+C in that window to stop it. Without Node.js the launcher opens the local HTML file.
3. Alternatively, open **index.html** in a modern browser on any platform. Keep the assets folder and scripts beside it. You can also run `node server.cjs` from the project folder.
4. Choose **Start learning**. Type `pwd` in the practice shell and press Enter. Read the explanation before moving on.

Use the same browser profile and launch method each time. Browsers keep separate storage for GitHub Pages, localhost and direct file access. Private browsing, site-data cleanup and some file security settings can erase or restrict local storage. Go to **Settings → Export** to back up your progress, practice schedule, bookmarks and notes. Use **Import** to restore that JSON file or transfer it between launch methods. Your backup includes your notes in plain text. Keep it private.

## Follow the path

Every level has a lesson, an activity, a hint, an optional solution and an explanation. Open **Learning path** to search or jump ahead. Each track contains six modules with ten levels each.

| Levels | Track | What you practice |
| --- | --- | --- |
| 001–060 | Linux & Terminal | Commands, files, folders, text filters, permissions, checksums and an archive investigation |
| 061–120 | Networking | Links, addresses, DNS, routing, web requests and explaining an outage |
| 121–180 | Ethical Hacking | Authorization, defensive review, risk, access policy, logs and remediation |
| 181–240 | OSINT | Research questions, archive queries, source independence, visual clues, maps, statistics and verification |
| 241–300 | Digital Forensics | Custody, bytes, file histories, clock correction, browser evidence and reporting |
| 301–360 | Case Files | Six investigations combining technical records, public claims, independent evidence and limitations |

For a first session, try levels 001–005. Revisit the same commands in **Terminal** without the prompts. For investigations, use the notebook icon to record the claim, record ID, observation, possible explanation and what you still cannot tell. Open **All case records** in a final case to cross-check exhibits.

**Review** keeps track of mistakes and opened solutions. A clean pass schedules a return after one day. Further successful reviews increase the spacing to 3, 7, 14 and then 30 days. Reviewing can maintain a streak. XP is awarded once per level.

**Field guide** has 86 entries and four tools. Try exact phrases and Boolean queries in the fictional archive, compare SHA-256 digests, toggle binary digits or normalize times to UTC. Use Ctrl+K to search levels, Escape to close a dialog, and the arrow keys and Tab in the shell for history and completion.

## How the lab works

- The local server listens only on the loopback interface. Its only purpose is to serve the static site. The learning app makes no external requests.
- The terminal is an in-memory simulation with 36 supported commands, a fixed clock and a limited set of options. Run `help` or `help grep` to look things up. Text searches use literal matches. Lessons check the requested operation and supported alternatives. A different Linux solution may need to be adapted to this practice shell.
- Each terminal lesson starts with fresh files. Free practice lasts until you reset the shell or reload the page. Use the reset icon if a file changes unexpectedly. Commands have no access to the host operating system.
- The investigations use fictional records and a bounded educational scope. Practice with authorized data. These exercises build foundations for further training and supervised work.

## Project notes

The runtime uses plain HTML, CSS and JavaScript, with no package install or build step. Fonts and the Lucide icon subset are bundled under **assets** with their licenses. The pixel illustrations were drawn for Tracepath. The optional Python scripts under **tools** can regenerate them with Pillow.

Run `node --test tests/*.test.cjs` with Node.js 22 or later for content, archive and shell checks. The optional `node tests/browser.cjs` integration suite uses Playwright with Chromium and a running localhost server. It creates a temporary isolated browser session and checks all 360 levels, progress, review, mobile routes, backup and offline file access.
