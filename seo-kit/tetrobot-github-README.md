<!--
  README for the public "tetrobot" GitHub repository.
  Copy this file to the repo root as README.md.
  Before publishing, resolve every TODO below and delete this comment.
  PATENT RULE: never add how the connector joins, locks or releases, or its
  contact layout. Describe only what it does.
-->

# TETROBOT

**Modular robot building blocks: Lego for real robots.**

TETROBOT is a modular robot building kit made by Nischay Robotics in Bengaluru, India. Identical motorised modules join by hand through identical universal connector faces, and power and data pass through the connectors to one central master box, so the same parts rebuild into a robot arm, a rover, a desk lamp or a shape of your own.

🌐 [nischayrobotics.in/tetrobot](https://nischayrobotics.in/tetrobot) · 📖 [How it works](https://nischayrobotics.in/how-it-works) · 🛠️ [Build guides](https://nischayrobotics.in/build) · ❓ [FAQ](https://nischayrobotics.in/faq) · ✉️ hello@nischayrobotics.in

<!-- TODO: record and add GIFs (keep each under ~5 MB, 720px wide). -->
| Pick-and-place arm | Two-wheeled rover | Desk lamp |
|---|---|---|
| ![TETROBOT pick-and-place arm picking up an object](docs/gifs/arm.gif) | ![TETROBOT two-wheeled rover driving](docs/gifs/rover.gif) | ![TETROBOT desk lamp aiming its light](docs/gifs/lamp.gif) |

## What it is

| Part | What it does |
|---|---|
| **Module** | Every TETROBOT module carries two ST3215 serial bus servos, one twists and one bends, so each module adds two degrees of freedom. |
| **Master box** | The master box is the brain and the battery: an ESP32-C3 controller and a rechargeable battery that power and control every module and tool tip joined to it. |
| **Tool tips** | A gripper, a coaxial wheel, and a camera + light tip (ESP32-CAM camera and LED light, also works as a desk light). |
| **Dashboard** | You control TETROBOT from a browser dashboard at `master.local`, with a slider for every servo (0–360°) and an animation timeline. |

Modules join by hand, and power and data flow through the connectors automatically. There are no cables to plug in.

> **TETROBOT V1 is not self-reconfiguring** and does not rebuild itself: you join and separate the modules by hand. Self-reconfiguring robots are a long-term research direction at Nischay Robotics, not a feature of V1.

## Demo builds

- **Pick-and-place arm** with the gripper tip. [Guide](https://nischayrobotics.in/build/pick-and-place-arm)
- **Two-wheeled rover** on coaxial wheel tips. [Guide](https://nischayrobotics.in/build/two-wheel-rover)
- **Wheeled rover with a gripper arm.** [Guide](https://nischayrobotics.in/build/two-wheel-rover)
- **Adjustable desk lamp** with the camera + light tip. [Guide](https://nischayrobotics.in/build/desk-lamp)

<!-- TODO: step-by-step instructions coming soon. -->

## The dashboard

1. Charge and switch on the master box.
2. Connect your phone or laptop to it over Wi-Fi (or put both on the same hotspot).
3. Open **http://master.local** in a browser.
4. Move each servo with its slider (0–360°) and use the animation timeline.

<!-- TODO: add a dashboard screenshot: docs/dashboard.png -->
![TETROBOT browser dashboard with servo sliders and an animation timeline](docs/dashboard.png)

## What's in this repository

<!-- TODO: describe the actual contents, for example firmware for the master box, the dashboard web app, example animations. Only list what is really here. -->

- `TODO/`: …

## Getting started

<!-- TODO: build and flash steps for whatever this repo contains (toolchain, board, upload command). -->

## Roadmap

<!-- TODO: confirm items and order. No dates until they are real. -->
- [x] TETROBOT V1: hand-joined 2-DOF modules, master box, gripper, browser dashboard
- [x] Coaxial wheel tip and camera + light tip
- [ ] Demo videos for every build
- [ ] Written documentation for the dashboard
- [ ] More tool tips
- [ ] Research: a self-reconfiguring generation of modules (R&D, not V1)
- [ ] Vision: a palm-sized shape-changing robot for everyday tasks

## Who it's for

TETROBOT is for robotics workshops and labs in schools and colleges, students, makers, R&D teams, and demos and exhibitions.

**Robotics workshop companies, schools and colleges can rent TETROBOT kits per workshop or buy them.** Book a demo at [nischayrobotics.in/contact](https://nischayrobotics.in/contact) or email hello@nischayrobotics.in.

## About

TETROBOT is designed and built by [Nischay Robotics](https://nischayrobotics.in/about), a robotics product company in Bengaluru, India. Founder: Nischay Sai D R, robotics engineer and founder of Nischay Robotics, Bengaluru.

- 2nd place at TechGium by L&T Technology Services, with a solo-built modular robotic arm.
- Exhibited TETROBOT at Bengaluru Tech Summit, November 2026.

[LinkedIn](https://www.linkedin.com/company/145547922) · [YouTube](https://www.youtube.com/@nischaysai35) · [Discord](https://discord.gg/XuX7EaHkw2) · [Linktree](https://linktr.ee/nischay35)

## License

<!-- TODO: choose a license for the code in this repo (for example MIT for software). The hardware design is not published. -->
