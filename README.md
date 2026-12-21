# Two View

A fracture and X-ray view trainer. The name comes from a basic rule of fracture
imaging: one view is not enough. It starts with the shoulder, and more body parts
are planned.

Pick a view, see how the patient, beam and detector line up in 3D, and compare the
simulated radiograph. The injury lab adds proximal humerus fractures and shoulder dislocations.

**For educational use only. Not for clinical diagnosis or patient care.**
All images are simulated. The app contains no patient data.

## Run it on your computer

You need [Node.js](https://nodejs.org). Open a terminal in the `frontend` folder.

1. Install the packages (first time only): `npx yarn@1.22.22 install`
2. Start the app: `npm run dev`
3. Open the address it prints: http://localhost:3000/two-view/
4. Press `Ctrl+C` in the terminal to stop it.

If PowerShell says running scripts is disabled, type `npm.cmd` instead of `npm`
and `npx.cmd` instead of `npx`.

To check the finished version of the site, run `npm run build`, then
`npm run preview`.

## Where things are

| Folder or file | What it holds |
|---|---|
| `frontend/src/config/shoulder.ts` | Text and angles for each X-ray view |
| `frontend/src/config/fractures.ts` | Fractures, dislocations and their teaching points |
| `frontend/src/components/` | The parts of the screen |
| `frontend/public/models/` | The 3D shoulder model |
| `frontend/vite.config.ts` | Build settings, including the site address |
| `frontend/public/third-party-licenses.txt` | Licenses for the packages, fonts and bone model |
| `scripts/build_bp3d_glb.py` | Rebuilds the 3D model from its source files |
| `memory/SPEC.md` | Detailed feature notes |

The app is a static site. It has no server, no database and no logins, and it
does not save anything.

## Credits

Bone model: BodyParts3D, (c) The Database Center for Life Science, licensed under
[CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).
Meshes were combined, repositioned and rescaled for this app. The app also splits
and moves them to show injuries.

Positioning reference: [Radiography 101](https://radiography101.org/articles/shoulder-xray-positioning),
used with attribution for non-commercial teaching. Radiography 101 has not reviewed or
endorsed this app.

Fracture codes: Meinberg E, Agel J, Roberts C, et al. Fracture and Dislocation
Classification Compendium, 2018. *J Orthop Trauma* 2018;32(Suppl 1):S1-S170.
[doi:10.1097/BOT.0000000000001063](https://doi.org/10.1097/BOT.0000000000001063)
Classification by the AO Foundation and the Orthopaedic Trauma Association (OTA).
The OTA [allows its use](https://ota.org/research/publications/fracture-and-dislocation-compendium)
for research, education and medical purposes, but not commercial use. This app uses
the codes and short labels only. The drawings are its own. The AO Foundation and OTA
have not reviewed or endorsed this app.

## License

The code is under the [MIT License](LICENSE). These parts are not covered by it:

- **Bone model** (`frontend/public/models/shoulder-bp3d.glb`): CC BY-SA 2.1 Japan.
- **Positioning material from Radiography 101:** belongs to its owner. Non-commercial
  teaching use only, with credit.
- **AO/OTA codes and labels:** belong to their owners. Non-commercial use only.
- **Packages and fonts:** see [third-party licenses](frontend/public/third-party-licenses.txt).
