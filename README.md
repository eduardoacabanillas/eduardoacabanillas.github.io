# eduardoacabanillas.github.io

My cybersecurity portfolio. Plain HTML, CSS and JavaScript, no build step.

- `index.html`: all the text. Edit facts here only. The terminal, the skills map and the counters read them from this page.
- `style.css`: colors and layout. The colors are at the top of the file.
- `js/app.js`: the menu, the screenshot zoom, the test squares, the timeline and the pause button. It loads the files below when they are needed.
- `js/globe.js`: the 3D globe, drawn with WebGL and no libraries
- `js/terminal.js`: the terminal and its list of commands. It never runs code.
- `js/topology.js`: the skills map
- `js/field.js`: the 4,032 CloudTrail dots
- `js/sound.js`: the optional sounds, made in the browser
- `js/reticle.js`: the corner marks around the button under the pointer
- `earth.webp`: the world map for the globe, made from Natural Earth data (public domain)
- `globe.webp` and `globe-small.webp`: still pictures of the globe. They show first, and stay if the live version can't run.
- `Eduardo-Cabanillas-Resume.pdf`: the résumé behind the download buttons. Replace it with a new file of the same name to update it.
- `command-center.webp` and `shift-report.webp`: Command Center screenshots. If you replace one, check the zoom positions in the `views` list and the `pieces` list in `js/app.js`.
- `badges/`: the official certification badges and the WGU logo. See "Badges and logos" below.
- `og.jpg`: the preview image for shared links
- `CHANGELOG.md`: what changed in each version
- `fonts/`: the three fonts (Space Grotesk, Inter and JetBrains Mono), with the licenses for the fonts and icons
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

After any change to `style.css` or a file in `js/`, raise the `?v=` numbers near the top of `index.html`. Without that, returning visitors can get old styles or scripts with the new page. The files in `js/` pick up the same number by themselves.

To add a skill, add it to the list in `index.html` (`data-about` is the line on its card, `data-in` is where it links) and add one position for it in `places` at the top of `js/topology.js`. The tests say if two labels touch.

## Badges and logos

The files in `badges/` are the issuers' own artwork. They were only scaled down and centered, so all nine look the same size.

- CompTIA A+, Network+, Security+, CySA+, PenTest+, Data+ and Project+: the "ce" badges from CompTIA's page on Credly. The "ce" versions match my records on CompTIA CertMetrics.
- Linux Essentials: the Linux Professional Institute page on Credly
- ITIL 4 Foundation: the PeopleCert page on Credly
- `wgu.svg`: the logo from wgu.edu, unchanged. It is made for a light background, so it sits on a white panel.

The names, badges and logos are trademarks of CompTIA, the Linux Professional Institute, PeopleCert and Western Governors University. They are here only to show the credentials I earned.

Linux Essentials and ITIL 4 Foundation have no Verify link because I haven't added a public record for them yet. To add one, copy how the CompTIA badges are written in `index.html`.

## What is simulated

- The network traffic on the globe. The label next to it says so.
- The Command Center screenshots use synthetic data.
- The CloudTrail dots: there is one for each of the 4,032 events, but the positions that light up are illustrative.
- The LLMNR diagram shows the usual steps of the attack, not the capture from the lab.

## Privacy and security

The content security policy only allows files from this site. No inline scripts, no third-party requests, no cookies. The site saves nothing on the visitor's device.
