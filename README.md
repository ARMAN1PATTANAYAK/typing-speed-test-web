# KeySprint — Typing Speed & Accuracy Test

A clean, zero-dependency typing speed test built with plain **HTML, CSS, and JavaScript**. Includes General English, Computer Science concepts, and short Code snippets.

## Features

- Live character-by-character highlighting (correct, error, and cursor position)
- Real-time Net WPM, accuracy percentage, error count, and countdown timer
- 3 timer presets (`30s`, `60s`, `120s`) and 3 passage categories (`General`, `CS Concepts`, `Code`)
- Personal best WPM saved per category & duration in `localStorage`
- Recent runs scoreboard table
- Light and dark mode toggle + `Esc` quick reset

## How to Run

Open `index.html` in any modern web browser and start typing inside the input box.

## Project Structure

```text
typing-speed-test-web/
├── index.html   # Layout, metrics cards, passage display
├── styles.css   # Styling, monospace typography, dark/light themes
├── app.js       # Timer, WPM/accuracy math, character diffing, storage
├── .gitignore
├── LICENSE
└── README.md
```

## What I Learned

- Calculating Net WPM and live typing accuracy from elapsed time
- Safely rendering per-character status spans using `document.createElement`
- Saving personal bests and recent test history in `localStorage`

## License

MIT License — see [LICENSE](LICENSE).
