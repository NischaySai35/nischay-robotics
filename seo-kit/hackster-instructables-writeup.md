# Hackster.io / Instructables project write-up

<!--
  Paste into Hackster.io ("New project") or Instructables. Add photos at each
  [PHOTO] marker. Resolve the TODOs first. Don't show or describe how the
  connector locks, releases or makes contact.
-->

**Title:** TETROBOT: Modular Robot Building Blocks You Join by Hand

**Elevator pitch (Hackster, 140 characters):** Identical 2-DOF servo modules join by hand into an arm, a rover or a desk lamp. Power and data flow to an ESP32-C3 master box.

**Tags:** robotics, modular robot, ESP32, ESP32-C3, ESP32-CAM, servo, ST3215, robot arm, rover, education, STEM

**Difficulty:** Easy (building with the kit)

---

## Story

TETROBOT is **modular robot building blocks, Lego for real robots.** Identical motorised modules join by hand through identical universal connector faces, and power and data pass through the connectors to one central master box. The same parts rebuild into a robot arm, a rover, a desk lamp or a shape of your own.

It took more than a year of building, breaking and fixing, at home in Bengaluru. An earlier modular arm took 2nd place at TechGium by L&T Technology Services, and I exhibited TETROBOT at Bengaluru Tech Summit in November 2026.

**One honest note:** TETROBOT V1 is not self-reconfiguring and does not rebuild itself. You join and separate the modules by hand. Self-reconfiguring robots are a long-term research direction, not a feature of V1.

[PHOTO: the kit laid out, with the master box, two modules and the gripper]

## How it works

- **Modules:** each one carries two ST3215 serial bus servos, one to twist and one to bend, so each module adds two degrees of freedom.
- **Master box:** an ESP32-C3 controller and a rechargeable battery that power and control every module and tool tip joined to it.
- **Connectors:** modules join by hand, and power and data flow through the connectors automatically, with no cables to plug in. (The connector's internal design isn't published.)
- **Tool tips:** a gripper, a coaxial wheel, and a camera + light tip (ESP32-CAM camera and LED light, also works as a desk light).
- **Dashboard:** a browser dashboard at `master.local`, with a slider for every servo (0–360°) and an animation timeline. Nothing to install.

[PHOTO: the dashboard on a phone]

## Things used in this project

| Item | Qty |
|---|---|
| TETROBOT master box (ESP32-C3 + battery) | 1 |
| TETROBOT 2-DOF module (2 × ST3215 serial bus servos) | 2 in the kit |
| Gripper tip | 1 |
| Coaxial wheel tip | for the rover |
| Camera + light tip (ESP32-CAM camera + LED light) | for the lamp |
| Phone or laptop with a browser | 1 |

Kit: [Tetrobot Kit V1.0](https://nischayrobotics.in/shop/tetrobot-kit-v1) (master box, two modules and a gripper)

## Step 1: Power up and connect

1. Charge the master box.
2. Switch it on and connect your phone or laptop to it over Wi-Fi (or put both on the same hotspot).
3. Open **http://master.local**.

## Step 2: Build steps (coming soon)

Step-by-step instructions for the pick-and-place arm, the two-wheeled rover (with and without a gripper arm) and the adjustable desk lamp are coming soon. <!-- TODO: add when the founder sends real steps. -->

[PHOTO / GIF: each demo build]

## Who it's for

TETROBOT is for robotics workshops and labs in schools and colleges, students, makers, R&D teams, and demos and exhibitions. Workshop companies, schools and colleges can **rent kits per workshop or buy them**. Book a demo at https://nischayrobotics.in/contact.

## Links

- Product: https://nischayrobotics.in/tetrobot
- Full build guides: https://nischayrobotics.in/build
- FAQ: https://nischayrobotics.in/faq
- YouTube: https://www.youtube.com/@nischaysai35
- GitHub: https://github.com/NischaySai35
- Contact: hello@nischayrobotics.in
