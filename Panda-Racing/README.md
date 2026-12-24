# Panda-Racing (`v0.5.2`)

Modular, true-scale 2.5D & 3D browser motorsport game featuring **Daytona International Speedway** and **Pocono Raceway** (all 4 oval & road-course layouts), **Modern (2026 Next Gen)** and **2010s (Gen 5 COT)** oval eras, **road racing with the Mazda MX-5 Cup car**, 4 camera views (**In-Car 3D**, **3rd-Person 3D**, **2.5D Chase**, **2.5D North-Up**), persistent tire rubber, tire blowouts/crash damage, and Claude's `v26c` real-time shadow & night-lighting engine.

## Quick Start
- **Local:** Open `index.html` in any modern browser (works offline via `file://` or any static server).
- **GitHub Pages:** Enable **Settings → Pages → Deploy from a branch → `main` / `(root)`** for live mobile & desktop testing.

## Road racing (Disciplines → Road → Mazda MX-5 Cup)
- **Steer:** A/D, arrow keys, or drag. A short tap is a small correction; holding the key turns more and more. With automatic pedals the car grips through corners even with the key held all the way. Go in too fast and the front pushes wide (understeer). Brake hard with S while turning and the rear steps out (oversteer); let go or steer the other way to catch it.
- **Pedals:** automatic by default. The car brakes for corners by itself, W brakes later and carries the speed of the fastest drivers, which is quicker but can slide, and S brakes. Settings → *Road racing pedals* → Manual gives you W and S yourself.
- **Tires:** front and rear wear separately. Smooth laps cost about 3% a lap; sliding and hard scrubbing cost much more.
- **Contact:** a nudge costs nothing. From about 15 mph of contact speed the damage climbs quickly, and a 45 mph hit takes more than half the car.
- **R** puts you back on the road.

## Camera Modes (`C` key or HUD button)
- **In-Car (3D):** Full cockpit, working mirror & dash, roll-cage shadows, Q/E look left/right.
- **3rd Person (3D):** Behind-the-car 3D chase view with full shadows, night lights, pit lift, and Q/E look.
- **Chase (2.5D):** Top-down rotating follow view with persistent tire rubber & overhead shading.
- **North Up (2.5D):** Top-down fixed-orientation follow view.
- **Map (`M`):** Full-complex overhead view with landmark labels.

## Credit (keep this)
three.js r170, MIT License, (c) 2010-2024 three.js authors.
USGS 3DEP lidar (public domain). Overture Maps Foundation. (c) OpenStreetMap contributors, ODbL.
