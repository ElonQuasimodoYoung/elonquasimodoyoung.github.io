# Donghao (Elon) Yang, portfolio

Personal site: https://elonquasimodoyoung.github.io/

Plain HTML, CSS and JavaScript. There is no build step and no runtime dependency.

| Path | What it holds |
| --- | --- |
| `index.html` | All page content |
| `assets/css/style.css` | Layout, type, colour and breakpoints |
| `assets/js/bridge.js` | The bridge: generated geometry, WebGL shaders, projection |
| `assets/js/main.js` | Scroll-driven camera, labels, reveals, navigation |
| `assets/fonts` | Archivo variable font (SIL Open Font License) |

## Run it locally

```
npx serve .
```

## Publish

Push to `main`. GitHub Pages serves the root of the branch.

## Good to know

- The bridge is a generated illustration. It contains no client data.
- With reduced motion turned on, the page skips the intro, camera sway and reveal animations.
- Without WebGL or JavaScript, all text stays readable.
