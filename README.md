# eduardoacabanillas.github.io

My cybersecurity portfolio. Plain HTML, CSS and JavaScript, no build step.

- `index.html`: all the text
- `style.css`: colors and layout
- `script.js`: the menu, the 3D dashboard, the screenshot zoom, the CloudTrail dots and the pause button
- `sea.js`: the 3D lighthouse scene, drawn live with WebGL
- `sea.webp`, `sea-phone.webp`, `sea-far.webp`: still pictures of the scene. They show first, and stay if the live version can't run.
- `Eduardo-Cabanillas-Resume.pdf`: the résumé behind the download button. Replace it with a new file of the same name to update it.
- `command-center.webp` and `shift-report.webp`: Command Center screenshots. If you replace one, check the zoom positions in the `views` list and the `pieces` list in `script.js`.
- `og.jpg`: the preview image for shared links
- `CHANGELOG.md`: what changed in each version
- `fonts/`: the two fonts (Space Grotesk and Inter), with the licenses for the fonts and icons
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

Each check prints PASS or FAIL.

## Update it

After a change to `style.css`, `sea.js` or `script.js`, raise the `?v=` numbers near the top of `index.html`. Without that, returning visitors can get old styles with the new page.

## Privacy and security

The content security policy only allows files from this site. No inline scripts, no third-party requests, no cookies.
