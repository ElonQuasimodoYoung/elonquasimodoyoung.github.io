# Donghao (Elon) Yang, portfolio

My personal site: https://elonquasimodoyoung.github.io/

Plain HTML, CSS and JavaScript. There is no build step and no runtime dependency.

| Path | What it holds |
| --- | --- |
| `index.html` | All page content |
| `assets/css/style.css` | Layout, type, colour and breakpoints |
| `assets/js/portrait.js` | Portrait that assembles from its own pixels (WebGL) |
| `assets/js/bridge.js` | The bridge model: generated geometry and WebGL shaders |
| `assets/js/rain.js` | Code rain behind the page |
| `assets/js/icons.js` | Skill and contact icons: Simple Icons (CC0) and Lucide (ISC) |
| `assets/js/main.js` | Navigation, interactive model, timeline |
| `assets/video` | The project film, with a separate cut for phones |
| `film` | Source of the film: a page that draws any frame, and the script that renders it |
| `assets/fonts` | Archivo variable font (SIL Open Font License) |

## Run it locally

```
npx serve .
```

## Change the film

Edit `film/film.js`, serve the folder, then render and encode. This needs Playwright and FFmpeg.

```
node film/render.js http://localhost:3000/film/ frames 30 0 1
ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 27 -maxrate 3M -bufsize 6M -pix_fmt yuv420p -movflags +faststart assets/video/bim-library.mp4
```

Add `?phone=1` to the address for the phone cut.

## Publish

Push to `main`. GitHub Pages serves the root of the branch.

## Good to know

- The film and the 3D model are generated illustrations. They contain no client data. Object codes come from Uniclass, and the design stages from the public TfNSW Digital Engineering Framework.
- With reduced motion turned on, the page shows still versions of the visuals.
- Without WebGL or JavaScript, the photo and all text are still there.
