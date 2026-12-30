# Donghao (Elon) Yang, portfolio

My personal site: https://elonquasimodoyoung.github.io/

Plain HTML, CSS and JavaScript. There is no build step and no runtime dependency.

| Path | What it holds |
| --- | --- |
| `index.html` | All page content |
| `assets/css/style.css` | Layout, type, colour and breakpoints |
| `assets/js/portrait.js` | Portrait that assembles from its own pixels (WebGL) |
| `assets/js/viewer.js` | 3D object viewer: generated road and bridge objects, WebGL shaders, pulling a model apart, picking and measuring |
| `assets/css/app.css` | The redrawn platform screens, used by the film |
| `assets/js/rain.js` | Code rain behind the page |
| `assets/js/icons.js` | Skill and contact icons: Simple Icons (CC0) and Lucide (ISC) |
| `assets/js/main.js` | Navigation, 3D bridge tour, timeline |
| `assets/video` | The project film, with a separate cut for phones |
| `film` | Source of the film: a page that draws any frame, and the script that renders it |
| `assets/fonts` | Archivo and Public Sans variable fonts (SIL Open Font License) |

## Run it locally

```
npx serve .
```

## Change the film

Edit `film/film.js` (timing and camera) or `film/ui.js` (the redrawn screens), serve the folder, then render and encode. This needs Playwright and FFmpeg.

```
node film/render.js http://localhost:3000/film/ frames 30 0 1
ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 27 -maxrate 3M -bufsize 6M -pix_fmt yuv420p -movflags +faststart assets/video/bim-library.mp4
```

Add `?phone=1` to the address for the phone cut.

## Publish

Push to `main`. GitHub Pages serves the root of the branch.

## Good to know

- The film follows the real platform's screens and workflow, redrawn in code. The bridge in the 3D tour is an example made for this page. Library totals and category counts are the platform's own, from December 2026. All other names, results and models are sample data.
- With reduced motion turned on, the page shows still versions of the visuals.
- Without WebGL or JavaScript, the photo and all text are still there.
