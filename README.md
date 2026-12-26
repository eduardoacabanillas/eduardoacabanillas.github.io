# eduardoacabanillas.github.io

My cybersecurity portfolio. Plain HTML, CSS and JavaScript, no build step.

- `index.html`: all the text. Edit facts here only. The terminal, the skills map and the counters read them from this page.
- `style.css`: colors and layout. The colors are at the top of the file.
- `js/app.js`: the menu, the screenshot zoom, the test squares, the timeline and the pause button. It loads the files below when they are needed.
- `js/opscenter.js`: the operations center at the top of the page. The room is a picture. This file adds the depth, the light along the network links and the lights on the racks, with WebGL and no libraries.
- `js/marks.js`: the counts in the overview, one mark for each thing counted
- `js/cases.js`: the project filter, the steps that change the case pictures, and the event with a SHA-256 fingerprint
- `js/airfield.js`: the cargo airfield at night behind Experience, also WebGL with no libraries. The runway, buildings, planes and lights are built from simple shapes in this file.
- `js/globe.js`: the sunrise over Earth in Contact, also WebGL with no libraries
- `js/terminal.js`: the terminal and its list of commands. It never runs code.
- `js/topology.js`: the skills map. `js/icons.js` holds its icons.
- `js/field.js`: the 4,032 CloudTrail dots
- `js/sound.js`: the optional sounds, made in the browser
- `js/reticle.js`: the corner marks around the button under the pointer
- `earth.webp` and `earth-small.webp` (phones): the maps for the globe in one picture: relief, city lights, coastlines and the tone of the land. Made from NASA images (public domain).
- `room.webp` and `room-small.webp` (phones): the operations center. `room-depth.webp` goes with it and holds two gray pictures: how near everything is, and the lights on the racks.
- `case-*.webp`: the pictures for the investigations. The lines, rings and labels on them are SVG in `index.html`, in the same coordinates as the pictures.
- `airfield.webp` and `dawn.webp`, with smaller copies: still pictures of the airfield and the sunrise. They show first, and stay if the live version can't run.
- `Eduardo-Cabanillas-Resume.pdf`: the résumé behind the download buttons. Replace it with a new file of the same name to update it.
- `command-center.webp` and `shift-report.webp`: Command Center screenshots. If you replace one, check the zoom positions in the `views` list and the `pieces` list in `js/app.js`.
- `badges/`: the official certification badges and the WGU logo. See "Badges and logos" below.
- `og.jpg`: the preview image for shared links
- `CHANGELOG.md`: what changed in each version
- `fonts/`: the two fonts (Archivo, and JetBrains Mono for the terminal), with the licenses for the fonts, icons and maps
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

After any change to `style.css` or a file in `js/`, raise the version in `index.html`: the `version` line near the top and every `?v=` number. Without that, returning visitors can get old styles or scripts with the new page. The files in `js/` pick up the same number by themselves.

To add a skill, add it to the list in `index.html` (`data-about` is the line under its name and can be left out, `data-in` is where it links). The map picks it up by itself. For an icon, add the name to `skills` in `js/icons.js`. Without one it gets a check mark.

To add a project, copy one of the `article` blocks in Projects. `data-kind` decides which filter shows it: `independent`, `guided`, `lab` or `academic`. A project with steps needs a `beats` list and a `stage` picture.

## Colors

| Use | Color |
| --- | --- |
| Page background | `#070B14` |
| Panels and the certifications and education band | `#0D1626` |
| Borders and lines | `#1A2B42` |
| Active things: main buttons, the current tab, dots and lines | `#3B82F6` |
| Links and highlights | `#7DD3FC` |
| Text | `#E2E8F0` |
| Quieter text | `#94A3B8` |

Red only marks a problem: an affected or rogue machine, the CloudTrail events a search finds, and a record that was changed. Text on the blue buttons is dark, because white on that blue is too hard to read (3.7 to 1, and the guideline is 4.5 to 1).

## Badges and logos

The files in `badges/` are the issuers' own artwork. They were only scaled down and centered, so all nine look the same size.

- CompTIA A+, Network+, Security+, CySA+, PenTest+, Data+ and Project+: the "ce" badges from CompTIA's page on Credly. The "ce" versions match my records on CompTIA CertMetrics.
- Linux Essentials: the Linux Professional Institute page on Credly
- ITIL 4 Foundation: the PeopleCert page on Credly
- `wgu-white.svg`: the white version of the logo from wgu.edu, unchanged. WGU makes it for dark backgrounds.

The names, badges and logos are trademarks of CompTIA, the Linux Professional Institute, PeopleCert and Western Governors University. They are here only to show the credentials I earned.

Linux Essentials and ITIL 4 Foundation have no Verify link because I haven't added a public record for them yet. To add one, copy how the CompTIA badges are written in `index.html`.

## What is simulated

These notes stay here. On the page, each project only says what kind it is, and the Command Center says that its demo uses synthetic data.

- The operations center at the top is a 3D scene, not a real workplace. Its screens show the Command Center screenshots, a world map and a network diagram. They show no live or measured data.
- The airfield behind Experience. It is not a real airport or an Amazon building, and the planes and network connections are made up.
- The pictures of the investigations are 3D illustrations, not photos or evidence. The ten marks on the hard drive stand for the ten pieces of potential evidence. Their positions are illustrative.
- The event in the SHA-256 demo is a sample. The fingerprint is real and is worked out in the browser.
- The Command Center screenshots use synthetic data.
- The CloudTrail dots: there is one for each of the 4,032 events, but the positions that light up are illustrative.
- The LLMNR picture shows the usual steps of the attack, not the capture from the lab.

## Privacy and security

The content security policy only allows files from this site. No inline scripts, no third-party requests, no cookies. The site saves nothing on the visitor's device.
