# Freeze Fighter

Freeze Fighter is a small, keyboard-controlled platform game built with HTML, CSS, and the HTML5 Canvas API. Freeze each chaser and use its icy body as a platform to reach the exit.

## Run it

Open `index.html` in a modern browser. No build step or dependencies are required.
## Installation and requirements

### Requirements
- A modern web browser
- A code editor (optional)
- No external libraries or dependencies

### Setup
1. Download or clone the repository.
2. Open the Freeze Fighter project folder.
3. Open index.html in your browser.
4. Start playing using the keyboard controls.

## Controls

- **A / D** or **Left / Right**: move
- **Space**, **W**, or **Up**: jump
- **E**: freeze the nearest unfrozen enemy within range

## How to play

Complete both levels before each 90-second timer expires. Frozen enemies become solid platforms, and every enemy must be frozen before the exit opens. Avoid the Level 1 ice spikes and Level 2 moving hazards; touching a chaser or hazard, falling off the course, or running out of time ends the run. Freeze an enemy for 100 points; finishing the final level adds a time bonus.
## Gameplay mechanics

- Player movement uses keyboard input.
- Jumping allows the player to reach elevated platforms.
- Enemies can be frozen temporarily.
- Frozen enemies act as solid platforms.
- Each level has its own obstacles and challenges.
- Players must reach the exit to progress.

## Project files

- `index.html` — game page and HUD
- `style.css` — responsive layout and visual styling
- `game.js` — Canvas rendering, physics, levels, input, and game rules
