# Warehouse Master: Idle Arcade 📦🎮

An addictive 3D Arcade Idle / Hybrid-Casual web game built with HTML5, JavaScript, and Three.js. 

Player controls a warehouse worker avatar to collect cargo boxes from conveyor belts, stack them vertically on their back, and deliver them to a shipping truck for cash. Earned cash is invested into expanding the warehouse, buying player upgrades, and hiring automated AI staff.

## 🚀 Playable Prototype Features
- **Joystick Controls**: Single-thumb virtual joystick & WASD / Arrow Key support.
- **3D Stacking Physics Engine**: Boxes stack vertically on character back with dynamic sway wobble.
- **Economic Loop**: Delivery truck unloading with floating text numbers (`+$15`).
- **Interactive Upgrade Pads**:
  - ⚡ **Player Movement Speed**
  - 📦 **Carrying Capacity**
  - 🤖 **Hire AI Worker Bots**
- **Procedural Web Audio SFX**: Pitch-climbing pickups, chime delivery, and upgrade fanfare sounds.
- **Simulated Monetization**: Rewarded Ad 2X Speed Boost button & Idle Offline Income collector modal.

## 🛠️ Tech Stack ($0 Budget)
- **Engine / Library**: Three.js (WebGL)
- **Audio**: Web Audio API Synthesizer
- **Styling**: Modern Glassmorphism CSS Overlay

## 📂 Project Structure
```text
warehouse-master-game/
├── index.html        # Main 3D WebGL game entry point
├── README.md         # Documentation & setup guide
└── .gitignore        # Git ignore rules
```

## 🎮 How to Run Locally
1. Clone this repository:
   ```bash
   git clone https://github.com/shwetamishra9294-eng/warehouse-master-game.git
   ```
2. Open `index.html` in any web browser (Chrome, Edge, Firefox, Safari).
3. No build tools or server setup required!
