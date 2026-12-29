# eduardoacabanillas.github.io

My cybersecurity portfolio. Plain HTML, CSS and JavaScript, no build step.

- `index.html`: the homepage, with the projects. The terminal and the skills map read their facts from this page.
- `projects/`: one folder for each project, with its page, its pictures and `share.jpg`, the preview for shared links. See "Project pages" below.
- `style.css`: colors, the homepage, and everything the project pages share with it. The colors are at the top of the file.
- `project.css`: the layout of the project pages
- `js/app.js`: what every page has: the menu, the pop-up terminal and the pause button. `js/home.js` starts the homepage and `js/project.js` starts a project page. They load the files below when they are needed.
- `js/gallery.js`: the projects on the homepage, one in the window at a time. See "The projects on the homepage" below.
- `js/hall.js`: the hall of servers behind the middle of the homepage, also WebGL with no libraries. See "The camera on the homepage" below.
- `tools/pages.js`: copies the header, the footer, the contact section, the related projects and the version from `index.html` into every project page and the resume. It also writes `404.html` and `sitemap.xml`. The small pictures of the related projects are in `tools/pictures.html`.
- `js/opscenter.js`: the operations center at the top of the page. The room is a picture. On top of it, this file draws what moves, with WebGL and no libraries: traffic on the eight project screens, the charts, monitors that change in brightness, their reflections in the desks and the floor, and the lights on the racks. It also lights up the screen under the pointer and flies the camera into it. It pauses when it is off the screen, draws less on slow devices, and leaves the still picture in place where it can't run.
- `js/poster.js`: the large project pictures, on the homepage and on the first screen of a project page. It moves the camera into the picture as the page scrolls, flies from one picture into the next, and sends light along the cables. `js/paths.js` holds the places of the cables. See "The first screen of a project page" below.
- `js/cases.js`: the steps that change the case pictures, and the event with a SHA-256 fingerprint
- `js/governance.js` and `js/network.js`: the interactive parts of the two case studies
- `js/airfield.js`: the cargo airfield at night behind Experience, also WebGL with no libraries. The runway, buildings, planes and lights are built from simple shapes in this file.
- `js/globe.js`: the sunrise over Earth in Contact, also WebGL with no libraries
- `js/terminal.js`: the terminal and its list of commands. It never runs code. On a project page it reads the homepage first, so the answers are the same everywhere.
- `js/topology.js`: the skills map. `js/icons.js` holds its icons.
- `js/field.js`, `js/wire.js` and `js/mail.js`: the replays of the CloudTrail, Wireshark and phishing projects. Each one is drawn from its time, so it can stop at any moment and jump to a stage. `js/film.js` holds what they share: the camera, light, lines and the names in the picture. `js/project.js` runs the buttons, and takes the names of the stages from the text of the page.
- `js/scenes.js`: the short scenes on the related projects at the end of a project page. Five are drawn over the picture of the card. The other three are the replays above. One card plays at a time: the one under the pointer, or else the cards in view take turns.
- `js/reticle.js`: the corner marks around the button under the pointer
- `earth.webp` and `earth-small.webp` (phones): the maps for the globe in one picture: relief, city lights, coastlines and the tone of the land. Made from NASA images (public domain).
- `room.webp` and `room-small.webp` (phones): the operations center. `room-depth.webp` holds two gray pictures: how near everything is, and the lights on the racks. `room-mask.webp` marks the screens (red), the floor (green) and the desks (blue). All of them come from the same 3D model as the numbers at the top of `js/opscenter.js`, so replace them together.
- `hall.webp` and `hall-small.webp` (phones): eight server racks side by side, from a 3D model. `js/hall.js` puts them on both walls again and again. `hall-lamps.webp` marks their small lights, so they can blink. `hall-still.webp` and `hall-still-small.webp` are still pictures of the hall.
- `room-light.webp`: how much of the light in the room comes from each lamp, for the opening. Ten small pictures: the eight screens, the monitors and the ceiling. It belongs to the same 3D model and only loads when the opening plays.
- `wall.webp` and `wall-small.webp` (phones): the eight project screens of the video wall from close by, two rows of four in the order of the projects. `room.webp` already shows them. These keep them sharp when the camera flies in. The links over the screens are in `index.html`, and their places are in `style.css` under `.wall`. A new project order or name means new pictures of the wall and the room.
- `brand/` and `icon.svg`: the symbol for the browser tab, phones and the skills map. See "Name and symbol" below.
- `case-*.webp`: the pictures for the investigations. `case-wire.webp` and `case-mail.webp` are stills from the replays, for browsers that don't play them. The lines, rings and labels on them are SVG in the page of the project and in `tools/pictures.html`, in the same coordinates as the pictures.
- `airfield.webp` and `dawn.webp`, with smaller copies: still pictures of the airfield and the sunrise. They show first, and stay if the live version can't run.
- `resume/`: the page that shows the resume. `Eduardo-Cabanillas-Resume.pdf` is the file behind the download buttons. See "Resume" below.
- `command-center.webp` and `shift-report.webp`: Command Center screenshots. If you replace one, check the zoom positions in the `views` list and the `pieces` list in `js/project.js`, and make a new `card.webp` and `report.webp` for the small card.
- `badges/`: the official certification badges and the WGU logo. See "Badges and logos" below.
- `eduardo.webp`: the photo in About Me
- `og.jpg`: the preview image for links to the homepage
- `CHANGELOG.md`: what changed in each version
- `fonts/`: the two fonts (Archivo, and JetBrains Mono for the terminal), with the licenses for the fonts, icons and maps
- `robots.txt` and `sitemap.xml`: for search engines
- `tests/site.test.js`: browser tests

## Run it on your computer

1. Open a terminal in this folder.
2. Run `python3 -m http.server 8000`.
3. Open `http://localhost:8000` in a browser.

## Run the tests

You need Node.js 20 or newer.

1. Open a terminal in this folder.
2. Run `npm install --no-save playwright`.
3. Run `npx playwright install chromium`.
4. Run `node tests/site.test.js`.

Each check prints PASS or FAIL. To run only some groups, add their names, for example `node tests/site.test.js terminal skills`.

## Update it

After any change to `style.css`, `project.css` or a file in `js/`:

1. Raise the version in `index.html`: the `version` line near the top and every `?v=` number.
2. Run `node tools/pages.js`. It needs Node.js and nothing else.

Without that, returning visitors can get old styles or scripts with the new pages. The files in `js/` pick up the same number by themselves. The tests fail if a page is out of date.

To add a skill, add it to the list in `index.html` (`data-about` is the line under its name and can be left out, `data-in` is where it links). The map picks it up by itself. For an icon, add the name to `skills` in `js/icons.js`. Without one it gets a check mark.

### Overview numbers

The four numbers are in the `feats` list in `index.html`. Each one is a number, what it counts, where it comes from, and a link. If a number changes, change it on its project page too. The tests check that they match.

- 183 tests: also on the Command Center page
- 9 certifications: the badges in Certifications
- 4,032 events: also on the CloudTrail page
- 100+ departures: also in Experience

### Resume

The page shows the original pages as sharp pictures, `page-1.svg` and `page-2.svg`. The same words are in `resume/index.html` as hidden text for screen readers. When the resume changes:

1. Replace `Eduardo-Cabanillas-Resume.pdf` with a new file of the same name.
2. Make new pictures of the pages. You need `pdftocairo`, which is part of Poppler. Run `pdftocairo -svg -f 1 -l 1 Eduardo-Cabanillas-Resume.pdf resume/page-1.svg`, then `pdftocairo -svg -f 2 -l 2 Eduardo-Cabanillas-Resume.pdf resume/page-2.svg`.
3. Make the same changes to the hidden text in `resume/index.html`, inside `<article class="hide" id="cv-words"`.
4. If the email, LinkedIn or portfolio address on page 1 moved, move the three `.spot` links in `project.css`.
5. Run `sha256sum Eduardo-Cabanillas-Resume.pdf` and put the new number in `pdf` in `tests/site.test.js`. Until then a test fails, as a reminder that the page may be behind the PDF.

### Project pages

Each project has its own address, such as `/projects/aws-cloudtrail/`. It is a real folder with an `index.html`, so links, refreshes and the back button work on GitHub Pages without any extra setup.

- Edit the text of a project in its own page.
- Don't edit anything between `<!-- shared:... -->` marks. `tools/pages.js` writes those parts.
- Edit the header, the footer, the contact section and the words about each project in `index.html`, then run `node tools/pages.js`.
- Old links from before version 8.0, such as `/#cloudtrail`, lead to the new page.

To add a project:

1. Copy one of the `project` blocks in `index.html`, and a button in the `strip` list below them. Both lists have the same order, which is also the order of Previous and Next. The line under the title names the technical field. Whether a project is a lab, a school project or a simulated case study belongs under Type on its own page.
2. Copy a folder in `projects/`, rename it, and change its text, title and description. `data-project` is the `id` of its block, and `data-related` names two related projects.
3. The heading on the page and the title on the homepage have to be the same.
4. Replace the pictures. `share.jpg` is 1200 by 630 pixels, and `thumb.webp`, the small picture in the row, is 336 by 189. Add a picture for the related projects to `tools/pictures.html`, with the `id` above it. For `poster.webp` and the pictures that go with it, see "The first screen of a project page".
5. Run `node tools/pages.js`.
6. Add the project to the `pages` list at the top of `tests/site.test.js` and run the tests.

### The projects on the homepage

- On a computer the section is several windows long, and what is in it stays in place. `js/gallery.js` works out from the scroll position which project shows. The buttons below and the Tab key move the page to the right position.
- On phones, and in windows less than 600 pixels high, it is a row to swipe through. The buttons become dots.
- The pictures are the ones from the first screen of each project page. CloudTrail, Wireshark and phishing have `show.webp` and `show-tall.webp` instead, the best moment of their replay. The replay starts over the picture after a moment and stops at the same view.
- Only the picture that shows and the ones on both sides are fetched right away.
- Without scripts the projects stand below each other.

### The first screen of a project page

One picture fills the whole window, with the title on top of it. It stays in place while the page slides over it.

- `poster.webp` (2400 by 1350) is for computers, and `poster-tall.webp` (1080 by 2160) is for phones and other upright windows. The title covers the lower left, so the subject belongs in the upper right, or in the upper half of the tall one.
- Five projects have pictures made from 3D models: Command Center, network, governance, Defender and forensics. `poster-depth.webp` and `poster-tall-depth.webp` say how near everything is, white for near. `js/poster.js` needs them to move the camera, and `js/paths.js` says where the camera goes and where the cables are. A new picture needs a new one of these too, in the same shape.
- CloudTrail, Wireshark and phishing open with the first view of their replay. Their `poster.webp` files are stills of it, and show until the replay is ready. The replay itself is one screen further down.
- Without a graphics card, without scripts and with reduced motion, the still picture stays.

### The opening of the homepage

On a first visit the room starts in the dark. The eight screens come on from left to right, then the monitors and the ceiling, and the camera goes back until the whole room is there. The times are in `turns` at the top of `js/opscenter.js`, and `js/home.js` decides whether it plays. It does not play for a visitor who comes from another page of this site, uses the back button, opens a link to a section, or wants less motion. The text is there from the start, and a click, a key or scrolling finishes it quickly.

### The camera on the homepage

Scrolling moves the camera of the four live scenes. `js/home.js` works out how far the page has moved and hands it to each scene: `rise` for the operations center, `walk` for the hall, `land` and `rise` for the airfield, and `near` for the Earth. The room also moves a little by itself (`--go` in `style.css`), and the links over its screens move with it. With reduced motion, the still pictures stay.

The hall is 62 meters long, and its open end leads to the airfield. The way from About Me to the projects starts at the operations center, and the way through Skills is counted back from the open end, so the camera always comes out just before Experience. `dim` makes the hall darker the more of the window is covered by text. While a project fills the window, nothing is drawn.

### Smooth movement

- `js/app.js` has one loop for everything that moves. Movement toward a goal goes through `toward`, which counts time, so it is equally fast at 30, 60 or 120 pictures a second.
- `pace` watches how fast the pictures follow each other. A device that can't keep up gets fewer pixels, and with too few the still picture comes back.
- The airfield and the Earth have `prepare`, which builds them in small steps. That starts two and a half screens before they are in view.
- `bitmap` unpacks a picture for the graphics card in the background.
- `ahead` fetches the files of a page when a link to it is touched, rested on or reached with the keyboard.

### Details that open on request

On the network and governance pages, `<details class="more">` holds what is not needed at first sight. The line on it names what is inside and how much, such as "IP addressing, 11 VLANs". The tests compare that number with the contents. These parts work without scripts, and they are all open on paper.

### The governance case study

Calder Strait Ferries is an invented company, and every rating, target, date and staff number in the case study is made up. The introduction says so once, and that has to stay. The page is `projects/cybersecurity-governance/index.html`. `js/governance.js` switches the ratings between current and projected.

Some numbers appear in more than one place, and the tests check that they agree:

- A risk's likelihood and impact are the `.matrix .g0` to `.g7` lines in `project.css` (`--l` and `--i` current, `--l2` and `--i2` projected). The rating next to its name is the two multiplied: 15 and up is critical, 10 and up is high, 5 and up is moderate.
- The board report repeats how many risks have each rating and how many people the governance chart adds.
- Every risk needs at least one control in the compliance table and one line in the roadmap.

The requirement numbers come from NIST CSF 2.0, PCI DSS v4.0.1 and the GDPR. The incident response steps follow NIST SP 800-61 Rev. 3, and the job roles are NICE Framework work roles.

### The network case study

Vantry Cold Storage is an invented company too. Every rating, date, price and address in it is made up, no equipment was bought or installed, and no traffic was recorded. The introduction and the project type say so once. They have to stay, and so do the words "Simulated traffic flows", "Estimated Budget" and "Proposed" in the headings.

All words are in `projects/secure-network-architecture/index.html`, so the page is complete without scripts. `js/network.js` draws the map and only knows where each device stands and which devices are connected:

- `gear` lists the devices with their icon and name. `wide` and `narrow` place them, `narrow` for phones. `at` is the position, `zones` are the boxes and `links` are the lines.
- A traffic scenario is a list of steps in the page. `data-path` names the devices the traffic passes, and the class is its color: `ok`, `look` or `no`. Two devices next to each other in a path need a link.
- `data-old` and `data-new` on a change or a risk are the devices to light up in each network.

The tests check that every path uses existing links, that each risk stands in the square of its rating, that the months of a risk match the roadmap, that the subnets don't overlap, and that the budget adds up.

## Colors

| Use | Color |
| --- | --- |
| Page background | `#070B14` |
| Panels | `#0D1626` |
| Borders and lines | `#1A2B42` |
| Active things: main buttons, the current tab, dots and lines | `#3B82F6` |
| Links and highlights | `#7DD3FC` |
| Text | `#E2E8F0` |
| Quieter text | `#94A3B8` |

Red only marks a problem: an affected or rogue machine, the CloudTrail events a search finds, and a record that was changed. Text on the blue buttons is dark, because white on that blue is too hard to read (3.7 to 1, and the guideline is 4.5 to 1).

## Name and symbol

The header shows the name in the same typeface as the first screen. The symbol is one shape that reads as an E and a C. It appears where there is no room for the name.

- `brand/ec.svg`: the symbol alone. The page uses the same shape, from the `ec` symbol at the top of `index.html`. It shows in the header on phones and narrow windows, and in the middle of the skills map.
- `icon.svg`, `brand/icon-16.png` and `brand/icon-32.png`: the browser tab, white on blue
- `brand/icon-180.png`: the home screen icon on phones
- `brand/icon-512.png`: for profiles and other places that ask for a large square picture

Colors: `#E2E8F0` on the page, white on `#3B82F6` for the icons.

## Badges and logos

The files in `badges/` are the issuers' own artwork. They were only scaled down and centered, so all nine look the same size. On the page they get a little smaller toward both ends. The reflection is the same file upside down (`class="twin"`), and `--feet` in `style.css` says how far the floor is from the lower edge.

- CompTIA A+, Network+, Security+, CySA+, PenTest+, Data+ and Project+: the "ce" badges from CompTIA's page on Credly. The "ce" versions match my records on CompTIA CertMetrics.
- Linux Essentials: the Linux Professional Institute page on Credly
- ITIL 4 Foundation: the PeopleCert page on Credly
- `wgu-white.svg`: the white version of the logo from wgu.edu, unchanged. WGU makes it for dark backgrounds.

The names, badges and logos are trademarks of CompTIA, the Linux Professional Institute, PeopleCert and Western Governors University. They are here only to show the credentials I earned.

Linux Essentials and ITIL 4 Foundation have no Verify link because I haven't added a public record for them yet. To add one, copy how the CompTIA badges are written in `index.html`.

## What is simulated

These notes stay here. Each project page says under Type what kind of project it is, and the Command Center lists its demo data as synthetic.

- The operations center at the top is a 3D scene, not a real workplace. Its video wall shows the eight projects, with the facts from their pages. The monitors on the desks show the Command Center screenshots, a network diagram and charts. The charts and the traffic are made up by a formula. They show no live or measured data.
- The hall of servers behind the middle of the page is a 3D scene, not a real data center.
- The airfield behind Experience. It is not a real airport or an Amazon building, and the planes and network connections are made up.
- The pictures of the investigations are 3D illustrations, not photos or evidence. The ten marks on the hard drive stand for the ten pieces of potential evidence. Their positions are illustrative.
- The event in the SHA-256 demo is a sample. The fingerprint is real and is worked out in the browser.
- The Command Center screenshots use synthetic data.
- The CloudTrail dots: there is one for each of the 4,032 events, but the positions that light up, and how many, are illustrative. The replay shows the order of the four stages, not clock times.
- The LLMNR picture shows the usual steps of the attack, not the capture from the lab.
- The MITRE ATT&CK techniques, "Recommended Mitigations" and the list of protocols with their ports are general knowledge about these attacks, not findings from the labs.

## Privacy and security

The content security policy only allows files from this site. No inline scripts, no third-party requests, no cookies. `connect-src` is there for the terminal, which reads the homepage when it runs on a project page. The pages tell each other which one the visitor comes from, for the way back to a project. Other websites are not told. The site saves nothing on the visitor's device.
