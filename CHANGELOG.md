# Versions

The current version number is in `index.html`, in the `version` line near the top. Visitors don't see it. With every update, add a version at the top of this list, then change that number and every `?v=` number in `index.html` to match and run `node tools/pages.js`, so browsers load the new styles and scripts right away.

Small changes add 0.1 (1.6 to 1.7). A full redesign starts a new whole number (2.0).

The code after each date is the commit for that version.

## 13.3 (December 29, 2026)

- The certification badges have no reflections anymore. Each badge is shown once, as its owner made it, with more free space around it. The floor and its line are gone too, because the line touched the badges.

## 13.2 (December 29, 2026, `fbe3458`)

- The hall of servers behind the middle of the homepage is gone. About Me, Overview and Skills stand on the plain dark background again, and the operations center sinks into it as the page scrolls.
- When the homepage opens, nothing shows through the dark operations center anymore. The hall did that until the lights came on.

## 13.1 (December 29, 2026, `dd5cc08`)

- On phones, the back button returns to the project the visitor comes from, also when the browser has to load the homepage again. Before, it showed the first project then.

## 13.0 (December 29, 2026, `ab3b5fa`)

- Every project has the whole window. On a computer the section stays in place while the page scrolls, the camera flies from one project into the next, and a row of eight small pictures jumps to any of them. CloudTrail, Wireshark and phishing play their replay over the picture. On phones the projects stand in a row to swipe through, about one screen instead of six. The row of pictures replaces the filter.
- The certifications stand on a dark, polished floor with their reflections, Security+ in the middle. On phones there are three rows: support, security, and data and projects. The badges and the Verify links are the same.
- The overview has no boxes. Four large numbers stand beside the terminal, which is now the main part.
- A hall of servers lies behind the middle of the page. The camera leaves the operations center, walks along the hall while the page scrolls, and comes out at the airfield. It is dark behind text and rests while a project covers it. Without a graphics card, without scripts and with less motion there is a still picture.
- "Back to Projects" and the back button return to the project the visitor comes from. For that, the pages of this site tell each other the address before. Other websites still get nothing.

## 12.2 (December 29, 2026, `166ef06`)

- The live scenes draw every picture on phones too. Before, they drew every second one to save battery.
- When a device can't keep up, the scenes get fewer pixels before the movement stutters. A phone that saves power shows only 30 pictures a second whatever the scenes do, so there they stay sharp.
- The airfield and the Earth are built in small steps before they come into view, and pictures for the graphics card are unpacked in the background. The page no longer stops for them while it scrolls.
- Camera movement counts time instead of pictures, so it is equally fast on every screen.
- Resting on a link to another page, touching it or reaching it with the keyboard fetches the files of that page, so it opens right away. Visitors who save data are left out.

## 12.1 (December 28, 2026, `1cd3bf9`)

- The replays of CloudTrail, Wireshark and phishing stay clear of the text above them. When the page was scrolled only part of the way, mostly on phones, the project facts covered the top of the replay and cut it off in a hard line. Now the scene stands below the facts and moves up with the page, and the dark ground of the title ends softly.

## 12.0 (December 28, 2026, `eaedc43`)

- The homepage has an opening. The operations center starts in the dark, the eight project screens come on one after another, their light spreads over the desks and the floor, and the camera goes back until the whole room is there. It takes under four seconds and never covers the text. It plays on a first visit only, and any input finishes it quickly.
- Every project page opens with one picture from edge to edge and the title on top of it. The camera moves into the picture as the page scrolls. Command Center, network, governance, Defender and forensics have new pictures for it, wide for computers and tall for phones.
- The replays of CloudTrail, Wireshark and phishing are part of that first picture. The camera flies from the title to the replay one screen further down, where it starts by itself.

## 11.0 (December 28, 2026, `1d31b16`)

- The picture on each project card plays a short scene from its own project: traffic fills the four network zones, the eight risks move to their projected ratings, an infected computer is cut off and cleaned, a disk is read piece by piece, and a frame moves over the parts of the Command Center dashboard. The cards for CloudTrail, Wireshark and phishing play their replays. One card plays at a time.
- The Wireshark and phishing pages have a replay like the one on the CloudTrail page. The stages are the steps that were already on those pages, and their texts always stay in view.
- The network and governance pages show their main points first, with about half as many words. The other tables and lists open with a click on a line that says what is inside. Nothing was deleted, and all of it is on the printed page.
- Scrolling down the homepage moves one camera from place to place: forward into the operations center, in for a landing at the airfield and out again along the runway, and away from the Earth as the sun comes up.
- On phones, the month numbers above the roadmap of the network project no longer cover each other.

## 10.4 (December 28, 2026, `4339668`)

- All text is about 10% smaller, on every page and every screen size. The headings are smaller too, and the first sentence of About Me is much quieter.
- There is more space between the project cards, inside them, and between the points of each job.
- The tools on the project cards are gray. They were light blue, the color of links, but they are not links.

## 10.3 (December 28, 2026, `1942411`)

- The attack replay on the AWS CloudTrail page starts by itself when it comes into view. It plays once and ends on the full path. It can be paused at any time, and it waits for the visitor with reduced motion.

## 10.2 (December 28, 2026, `50d058c`)

- The AWS CloudTrail page has an attack replay. Play sends a search across the 4,032 events, and the camera follows the attacker through the four stages: account compromise, data access, persistence, and account manipulation. Each stage shows its finding, MITRE ATT&CK technique and mitigation, and the last view shows the full path.
- The replay starts only when a visitor presses Play. It can be paused, and every stage can be opened by itself. With reduced motion it is a row of still pictures.

## 10.1 (December 28, 2026, `e571cb2`)

- The cards of the network and governance projects start with "Designed", because "Design project" sounded odd.

## 10.0 (December 28, 2026, `b8e21d0`)

- The video wall on the first screen shows my eight projects in place of a world map, one on each screen: the Command Center, eleven VLANs, eight rated risks, 4,032 events and so on. The room was rendered again with their light.
- Every screen is a link. It lights up under the pointer, and the camera flies into it on the way to the project.
- All eight screens fit in every window, also in squarer ones, like a tablet held sideways.
- Fixed: on slow computers the room turned white for a second before the still picture came back.
- New preview image for links to the homepage.

## 9.3 (December 28, 2026, `8104422`)

- The headline is "Cybersecurity Graduate Seeking IT Support & SOC Roles", also on the preview image for links to the homepage.
- The browser tab says "Eduardo Cabanillas | Cybersecurity Portfolio", and the projects section is called "My Projects".
- The network and governance cards call the work a design project.

## 9.2 (December 27, 2026, `361d815`)

- Education: 21 courses in six groups, in two rows of three on a computer, two columns on a tablet and one on a phone.

## 9.1 (December 27, 2026, `89f78ee`)

- First screen: the introductory paragraph is gone. The degrees and certifications stand on three cards that lead to Education and Certifications.

## 9.0 (December 27, 2026, `7e7d7b7`)

- Project cards: a technical category for each project, such as "Network Security Engineering · Architecture Design". What kind of project it is (independent, lab, academic or simulated case study), the platform and the date stay on each project page.
- Project filter: Software development, Architecture and GRC, Security operations, and Forensics.
- Education: a group for the two artificial intelligence courses.

## 8.9 (December 27, 2026, `60f1868`)

- Command Center page: "Elapsed time" instead of "Age" for problem chutes.

## 8.8 (December 27, 2026, `ea99f6e`)

- New resume: the PDF, the two pages on the resume page and the hidden words. It adds volunteer experience and a link to the portfolio.
- The links on the resume are in their new places, and never overlap on phones.

## 8.7 (December 27, 2026, `6b90064`)

- About Me has a photo. It sits beside the text on computers and tablets, and between the first two paragraphs on phones.

## 8.6 (December 27, 2026, `900ee1d`)

- The resume page shows only the original resume. The Original and Text buttons are gone. The words stay in the page as hidden text for screen readers.
- The email and LinkedIn links on the original resume also work on phones.
- "Resume" is written without accents everywhere on the site.
- The sound button and the interface sounds are gone.
- About Me has new text and its own look: the opening in large type, the rest set off to the right, and a soft blue light from the side. The paragraphs brighten as you scroll to them.
- About Me is in the menu, right after Home. On the Overview, which is not in the menu, nothing is marked.
- The `about` command in the terminal shows the text of that section and nothing else.
- After the back button, the page is back in its old place at once instead of gliding down from the top.
- New introduction on the first screen. The margins on desktop screens are wider, and the wall of screens keeps clear of the text at every width.

## 8.5 (December 27, 2026, `66323d4`)

- The resume can be viewed on the site without downloading it. Its own page (`resume/`) shows the original pages in one big box. A Text button shows the same words as text, for phones and screen readers, and there is a button to download the PDF.
- The resume button in the header and the one on the first screen open that page. The one in Contact still downloads the PDF.
- The `resume` command in the terminal opens the page and has a link to the PDF.
- The `contact`, `github` and `linkedin` commands also work on the "Page Not Found" page.

## 8.4 (December 27, 2026, `e85acf0`)

- New About Me section between the first screen and the Overview, in my own words.
- The `about` command in the terminal shows this section.

## 8.3 (December 27, 2026, `0279d3e`)

- The header shows only the name, larger and in the style of the first screen. The two-color EC mark is gone.
- A new symbol, one shape that reads as an E and a C, takes the place of the name on phones and sits in the middle of the skills map.
- New icons for the browser tab and phones, and new preview pictures for shared links.

## 8.2 (December 27, 2026, `229c04e`)

- Rewrote the text on the homepage and all eight project pages in concise technical language. The hero, the four overview numbers, and every fact from the resume are the same.
- Removed the lines under section headings, the captions under pictures, the instructions, and the repeated notes about simulated work.
- Each project says what kind of work it is once, in its introduction and its details. "Company" and "Figures" are gone. The details are now type, domain, technologies, and date.
- Network page: new names for devices, traffic flows, risks, and tables. The roadmap and the controls are labeled as proposed, and the costs as estimated.
- Governance page: policies, controls, and roadmap items use the terms of the frameworks they come from.
- Phishing page: removed the list of questions, because it repeated the five steps.
- Shorter page descriptions, so search results show them in full.

## 8.1 (December 27, 2026, `9ee3fcb`)

- New Overview: four cards with the tests, certifications, CloudTrail events and aircraft departures. Each opens its project page or its section. They replace the grid of squares and the table.
- The ten pieces of potential evidence are now only in the digital forensics project.
- The terminal has a separate area for the answers, the prompt and the suggested commands. The full command list is visible from the start, and long answers fade at the edges instead of being cut off.
- On phones the prompt is shorter, the suggested commands wrap, and a long command keeps the cursor in view.
- Fixed: answers in the terminal stayed invisible while motion was paused.
- Fixed: a menu link from a project page could stop above or below the section it leads to.

## 8.0 (December 27, 2026, `2d8b0a9`)

- Every project has its own page and its own address, such as `/projects/aws-cloudtrail/`. The homepage shows them as a gallery of eight cards, with the Command Center as the largest.
- The filter shows all projects, independent projects, case studies, hands-on labs and simulations, or academic projects. The back button returns to the same view.
- Each page is laid out for its project: the Command Center opens with the dashboard, the network with its map, the governance program with its risk matrix, and the investigations with a picture that follows the steps.
- New on the pages: objectives, questions and findings, the security controls, the skills used, and MITRE ATT&CK techniques for the two attacks.
- New pictures for the network, the risk matrix and the CloudTrail events.
- Each page has a link back to the projects, the previous and next project, two related projects, and its own title, description and preview picture for shared links.
- The terminal works on every page. `projects` lists the pages and `open` goes to one, for example `open 2`. The skills map, the overview and the capstone link lead to the new pages too.
- Old links such as `/#cloudtrail` lead to the new pages. A wrong address shows a page with a way back.
- Added `robots.txt` and `sitemap.xml` for search engines.

## 7.4 (December 27, 2026, `119a9b9`)

- New project: Enterprise Secure Network Architecture & Modernization, a simulated case study of an invented frozen food company. Its center is an interactive network map with zoom, pan, reset, a full-screen view and a switch between the legacy and the modernized network.
- Seven traffic scenarios play on the map, in both networks. Green is allowed, amber is inspected or suspicious, red is blocked.
- The panel next to the map explains the six main changes, all 23 components, each scenario and ten risks with a heatmap and a filter. A risk lights up its devices on the map.
- Below the map: twelve engineering decisions, the address plan with firewall rules, a 15-month roadmap and an estimated budget.

## 7.3 (December 27, 2026, `833a498`)

- New project: Enterprise Cybersecurity Governance & Risk Management, a simulated case study of an invented ferry company. It has seven parts: a risk matrix that shows the ratings today and after the plan, the governance structure with staffing, a map of controls to NIST CSF 2.0, PCI DSS and GDPR, the incident response lifecycle, the continuity workflow with recovery targets, a 12-month roadmap, and a report to the board.
- Every part says that its figures are hypothetical.
- The project filter has a Case study button, and the terminal lists the new project.

## 7.2 (December 26, 2026, `39aa33a`)

- New introduction on the first screen, with the degree, the date and the certifications above it.
- The operations center moves: traffic on the world map and in the network diagram, live charts, monitors that slowly change in brightness, and reflections in the desks and the floor. The room itself has new screens and a clearer network diagram.
- An EC monogram replaces the round logo in the header, the browser tab, the skills map, the footer and the picture for shared links.
- The header is lighter: plain icons for sound and motion with their names on hover and focus, an outlined terminal button, and a blue resume button. It gets slimmer after scrolling.
- Education shows the date of the degree, the program recognition, twelve courses in three groups, and the master's degree that starts in January 2027. The terminal shows the same.
- The browser tab says "Eduardo Cabanillas | IT & Cybersecurity".
- Fixed a calculation in the airfield that could go wrong on some graphics cards.

## 7.1 (December 26, 2026, `3051699`)

- Removed the labels on the background scenes, the captions under the project pictures and the notes about how things are drawn.
- Each project says once what kind it is. The Command Center mentions its synthetic data in that same line.
- Shorter text in the terminal, the screenshot captions, the skills, Contact and the investigation steps.
- The pop-up terminal opens with `whoami` in place of an instruction.
- Fixed a black strip that could show under the Earth in Contact on phones.

## 7.0 (December 26, 2026, `0c0f0f8`)

- The first screen is an operations center: a video wall with a network map and the Command Center, rows of desks, server racks and light on the floor. The headline is "IT Support & Cybersecurity", with the degree right under it.
- The airfield moved behind Experience at Amazon Air.
- Overview: five counts, each drawn as that many marks and linked to the work behind it, in place of the table. The terminal stays.
- Projects: a filter by kind of project, and a layout of its own for each case. The investigations have pictures of the equipment that change with each step.
- Command Center: one mark for each role, permission and protected route, and a sample event with a real SHA-256 fingerprint to edit.
- Skills: eight areas around a core. Picking one opens its skills with icons and links to the work. The list is still there.
- Experience: the numbers stand next to each role.
- Education: the white WGU logo sits directly on the dark page. The white panel is gone.
- The version number and date are no longer shown on the page.

## 6.1 (December 26, 2026, `88f8936`)

- The first screen is a cargo airfield at night in place of the globe: a wet runway, parked freighters, mountains, planes that take off and network connections between the buildings.
- The camera drifts slowly, follows the pointer a little, turns when you drag it and climbs as you scroll.
- The Earth stays in Contact as the sunrise.
- New still pictures and a new preview image for shared links.

## 6.0 (December 26, 2026, `1a36f21`)

- New visual identity in midnight blue, slate and steel, with blue for what is active and ice blue for links.
- The globe is a realistic Earth at night, with NASA relief and city lights, a real day and night side and thin air at the edge. The dots, projector, rings, radar sweep and orbits are gone.
- Contact is the same planet at sunrise.
- One typeface, Archivo, in a wide cut for headings. The terminal keeps JetBrains Mono.
- The terminal has blue and white syntax colors.
- One light for the whole page. The grid background, glowing borders, scan lines and blurred header are gone.
- Certifications and Education share one lighter band, so the badges stand without a box around them.
- Slower, quieter motion on the globe, the skills map, the CloudTrail events and the LLMNR diagram.
- Red is only used for the attacker. Badges, logos and screenshots keep their own colors.

## 5.1 (December 26, 2026, `61bd3e4`)

- Certifications show the official badges from CompTIA, the Linux Professional Institute and PeopleCert in one gallery. The Verify links are the same. The animated line patterns are gone.
- Education is its own section, with the WGU logo and the degree up front.
- Rewrote the text to be shorter and plainer. Removed the introductions under headings, the status label, the interface captions and the notes about how things work.
- Section headings are smaller. Most boxes, pills, gradients and glows are gone.
- Projects start with a list, and each case file has its own layout.
- The overview is a table of where I did each kind of work, next to the terminal.
- Experience is written in full sentences from my resume.
- Skill cards say what I did with each skill, not what the skill is.
- Contact is on the left, with the globe rising on the right.

## 5.0 (December 26, 2026, `f691391`)

- Full redesign as a cyber operations command center: near-black background, emerald and cyan light, one design system for every section.
- The first screen has a live 3D globe with a real world map, network connections, orbits and a radar sweep. Drag it to turn it. The traffic is simulated, and the page says so.
- A working terminal, on the page and in a pop-up you can open from anywhere. It answers from the page's own text.
- An overview with my real numbers: tests, certifications, labs, degrees and recent work.
- Projects are case files with scenario, analysis and findings.
- Skills are an interactive map with 46 skills in 8 areas. A plain list is one click away.
- Certifications are a registry, each with its own line pattern.
- Optional interface sounds. They are off until you turn them on.
- Removed the lighthouse, the sea and everything that went with them.

## 4.0 (December 26, 2026, `4191269`)

- The first screen is a live 3D night sea with a lighthouse and a turning beam. The Contact section goes back to it.
- The Command Center dashboard floats in pieces and comes together as you scroll. The zoom buttons work as before.
- The 4,032 CloudTrail events are a 3D field across the whole screen. Each step lifts the events it finds.
- Bigger headings and numbers, fewer boxes, and a timeline that lights up as you scroll.
- The CompTIA cards use the plus sign from their names.
- A Pause motion button. Visitors who ask their device for less motion get still pictures.

## 3.0 (December 25, 2026, `b9a63bc`)

- Full redesign: new colors, fonts, spacing and cards.
- The first screen says who I am, which jobs I want and my main qualifications.
- Projects come first. The Command Center has large screenshots with buttons that zoom in on each part.
- The Defender, CloudTrail and Wireshark projects each have their own diagram. Longer details open with a click.
- Skills are cards that link to related projects. Experience is a timeline.
- Certifications and education share one section, and every Verify link is still there.
- Removed the lighthouse game.
- Browser tests in `tests/`.

## 2.3 (December 25, 2026, `e907023`)

- Links to other sites and full-size screenshots open in a new tab.

## 2.2 (December 25, 2026, `ad35157`)

- Fixed: returning visitors could see the new page with the old styles, so pictures ran off the screen.

## 2.1 (December 25, 2026, `c424ece`)

- Screenshots of the Command Center dashboard and shift report in the first project.

## 2.0 (December 25, 2026, `b408c8b`)

- New introduction with career direction, resume download and contact links.
- Header that stays in view, with a menu on small screens.
- Six projects in a new order, each labeled and written in the same structure.
- Skills grouped by job area, and a clearer Experience section.
- Main certifications shown first.
- Preview image and details for sharing on LinkedIn.
- Accessibility and phone layout improvements.

## 1.6 (December 25, 2026, `ee2a1ca`)

- Added the version number at the bottom of the site, and this list.

## 1.5 (December 25, 2026, `19fe36d`)

- Rewrote the text on the whole page.

## 1.4 (December 25, 2026, `0b44e39`)

- Added the star shield, the moving sea with a pause button, and the interactive CloudTrail dots.

## 1.3 (December 25, 2026, `eb65f7e`)

- Added verify links to seven CompTIA certifications.

## 1.2 (December 25, 2026, `75dcaf3`)

- Added the Experience section.

## 1.1 (December 25, 2026, `13db250`)

- Added projects, skills, certifications, education and contact links.

## 1.0 (December 25, 2026, `be8bcbe`)

- First version, with the lighthouse scene.
