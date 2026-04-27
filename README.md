# paint

![](docs/screenshot.png)

A small in-browser paint app. Brush, eraser, line, rectangle, paint bucket, color picker, undo, and a download as png button.

I built this because I wanted to write a flood fill from scratch. The rest of the tools came along for the ride.

## The flood fill

When you click with the bucket, the app reads the whole canvas once with `getImageData`, picks the pixel under your cursor as the target color, then walks outward through the 4-neighbors using a stack. Each pixel that matches the target gets overwritten with the new color. At the end the modified buffer goes back with `putImageData`. One read, one write, no per-pixel canvas calls in the hot loop.

The recursive version of this is shorter to write but it blows the JS stack on anything bigger than a small region. The iterative stack version handles a full 900x600 canvas without issues.

## Tools

- brush, with size slider (1 to 60 px)
- eraser (paints white, since the canvas is opaque)
- straight line, dragged from start to end
- rectangle outline
- paint bucket fill
- color picker plus a row of 10 quick swatches
- undo, last 30 states
- clear and download as png

## Keys

- b brush, e eraser, l line, r rectangle, f fill
- ctrl+z (cmd+z on mac) for undo

## Undo

Before any action that changes the canvas, the app pushes the current `ImageData` onto a stack capped at 30. Undo pops and `putImageData`s it back. Memory wise, 30 frames at 900x600 is around 65 MB, which is fine for a doodle but I wouldn't push it much further without a smarter approach.

## Run it

No build step.

```
git clone https://github.com/secanakbulut/paint.git
cd paint
open index.html
```

## Files

- `index.html` toolbar plus canvas
- `style.css` panel layout, palette swatches, light dark-mode awareness
- `paint.js` tool state, drawing, flood fill, undo

## License

PolyForm Noncommercial 1.0.0. Free to fork and learn from, not for commercial use.
