# Pipit

A little lookout for blind walkers. Pipit uses the phone's camera to notice people, vehicles and common obstacles, and speaks only when it matters. It ticks while it is working and says so when it can't see.

**Pipit misses things, including holes, steps and glass. It supports a cane or guide dog and never replaces one.**

## What's here
| Folder | What it is |
|---|---|
| main folder | The Pipit phone app |
| `walk/` | A 3D walking simulation. It runs an early version of the alert rules with positions from the 3D world, **not a real camera or AI** |
| `glasses/` | 3D design for future camera glasses, with print files and [build steps](glasses/BUILD.md). Not built or worn yet |

## Run it
Put these files on any https website, such as GitHub Pages, and open the link on a phone. To try it on a computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## How it works
| File | Job |
|---|---|
| `detector.js` | Finds objects with YOLOX-Nano, on the phone. No pictures leave it |
| `rules.js` | Follows each object, estimates distance and arrival time, and picks what to say |
| `words.js` | English and Bahasa Melayu |
| `app.js` | Camera, speech, sounds and screens |
| `sw.js` | Lets Pipit open without internet |

Distances are estimates from typical object heights. Settings to tune are at the top of `rules.js`.

## Credits
[YOLOX](https://github.com/Megvii-BaseDetection/YOLOX) (Apache 2.0), trained on COCO. [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). [three.js](https://threejs.org) (MIT). People in the simulation: [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0). Built with help from Claude (AI) for research, code, 3D design and writing.
