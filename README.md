# CampusOS

[**Open live demo**](https://ghaaani.github.io/campus-os/) · [Français](README.fr.md) · [Code](docs/app.js) · [Test](tests/smoke.py)

A school register for taking attendance, reviewing simulated fees and managing student status. Try it with seven active records and one archived record. All are fictional.

![CampusOS — desktop preview](docs/preview.webp)

## Built with

- **Languages:** HTML, CSS and JavaScript for the app, Python for the browser test
- **In the browser:** ES modules, `localStorage`, the native `<dialog>`, Web Audio, Clipboard, SVG and CSV export
- **Testing and hosting:** Playwright and GitHub Pages
- **Skills shown:** interface design, keyboard access, responsive layout, data rules with undo

No framework and no build step.

## Try it in a minute

1. Start on 15 December 2026. Choose **Mark the rest present**. Attendance changes from 57% to 86% and the existing absence stays intact. Choose **Undo** before editing another mark or changing filters. You can also call the roll from the keyboard with P, L, A and the arrow keys. Pressing the same mark again clears it.
2. Open **ST-101** to see the last seven marked days, simulate a credit of 500 MAD, then archive the record. Switch to **Archived** and reactivate it. The credit is preserved.
3. Choose **Call the roll** to mark one student at a time with P, L or A. Each mark lands as a stamp, and the end gives a note for the office that you can copy. **Undo this roll** puts every mark back.
4. Move between days, filter by program and select **Enroll student** to create a new anonymous ID.
5. **Export CSV** saves the current selection with the date, status, attendance mark and balances.

## How it works

### Register rules

- The roster assigns a stable incremental ID to a fictional student. Archiving toggles membership of the active list. Reactivation retains past marks and credits.
- The selected date indexes attendance. The percentage counts Present and Late over the entire filtered group, including unmarked records in the denominator. **Mark the rest present** touches only unmarked records. Undo is limited to the current bulk operation.
- Outstanding balance is the original fee minus opening credit and simulated entries. Amounts are positive whole dirhams capped at the remaining balance. Undo removes the last simulation for that student. Balances reflect all entries, even if a different attendance date is selected.
- State uses localStorage key `campus.register.1`. **Reset sandbox** restores the example roster. CSV exports use plain numbers in MAD.

## Run locally

Clone the repository and serve the static files with Python 3. No build step or API key is required for the web app.

```sh
git clone https://github.com/Ghaaani/campus-os.git
cd campus-os
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [localhost:8080](http://127.0.0.1:8080/). GitHub Pages serves `main` → `/docs`.

## Verification

The browser test covers blank-only updates, undo, overpayment rejection, a simulated credit, archive and restore, date separation, enrollment, page reload and CSV output.

In a second terminal at the repository root, run the browser test against the local site.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

## Scope and limitations

This standalone browser edition models a student register. There is no payment processor, accounting integration, server database, login or permission system. The roster represents current membership even when viewing another date. Keep real student and payment information out of the demo.

## Design reference

[Frappe Education · Student Attendance Tool](https://docs.frappe.io/education/student-attendance-tool) — a reference for group attendance. CampusOS keeps recorded absences intact when the user fills blanks.
