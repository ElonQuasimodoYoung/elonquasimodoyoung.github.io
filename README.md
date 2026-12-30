# Donghao (Elon) Yang, portfolio

My personal site: https://elonquasimodoyoung.github.io/

Plain HTML, CSS and JavaScript. There is no build step and no runtime dependency.

| Path | What it holds |
| --- | --- |
| `index.html` | All page content |
| `assets/css/style.css` | Layout, type, colour and breakpoints |
| `assets/js/portrait.js` | Portrait that assembles from its own pixels (WebGL) |
| `assets/js/bridge.js` | The bridge model: generated geometry and WebGL shaders |
| `assets/js/main.js` | Navigation, project visuals, timeline |
| `assets/fonts` | Archivo variable font (SIL Open Font License) |

## Run it locally

```
npx serve .
```

## Publish

Push to `main`. GitHub Pages serves the root of the branch.

## Good to know

- The project visuals are generated illustrations. They contain no client data.
- With reduced motion turned on, the page shows still versions of the visuals.
- Without WebGL or JavaScript, the photo and all text are still there.
