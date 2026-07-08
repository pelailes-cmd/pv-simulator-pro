# PV Simulator Pro

An interactive PV system simulation and customer-presentation tool, built with **Expo SDK 54**, **TypeScript**, **Expo Router**, **React Native SVG**, and **Zustand**. Design hybrid, grid-tie, off-grid, PV+UPS, and PV+battery systems by dragging equipment onto a single-line-diagram canvas, validate the design, run the simulation, and present the result to a customer.

The whole app is designed to run in **Expo Go** for fast iteration on a real device, with no custom native modules.

---

## Quick start

```bash
# 1. install
npm install

# 2. start the Metro bundler
npx expo start

# 3. open Expo Go on your phone and scan the QR code shown in the terminal
```

The first launch may take a minute while Metro warms up. After that, hot reload is instant.

### Run the engine tests

The simulator core (validation + electrical calculations) is pure TypeScript with no React/Expo dependencies, so the tests run without a device:

```bash
npm test
```

This runs `src/engine/__tests__/runTests.ts` via `tsx` and exercises:
- formula tests (PV string V, array power, load current for AC/DC and single/three-phase, breaker sizing, time-of-day output)
- pin-compatibility rules (DC/AC, ground-only)
- seed-template validation (Grid-Tie, Hybrid, Off-Grid, PV+Battery — all should pass)
- invalid-template assertions (Hybrid without battery, PV→AC direct, PV overvoltage, floating pin)
- end-to-end simulation across the templates including the time-of-day slider

---

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Expo SDK 54 |
| Language | TypeScript (strict) |
| Navigation | `expo-router` (file-based, typed routes) |
| Rendering | `react-native-svg` for diagrams, plain RN for UI |
| Gestures | `react-native-gesture-handler` (root provider only) |
| Animations | None custom — Reanimated installed and configured for future use |
| State | `zustand` (single project store) |
| Storage | In-memory (designed so an AsyncStorage adapter can be added) |
| Tests | `tsx` runs a self-contained test harness against the engine |

### Dependencies pinned in `package.json`

```
expo ~54.0.0
expo-router ~6.0.0
expo-status-bar ~3.0.0
expo-linking ~8.0.0
expo-constants ~18.0.0
expo-splash-screen ~31.0.0
expo-system-ui ~6.0.0
react 19.1.0
react-native 0.81.0
react-native-svg 15.12.0
react-native-gesture-handler ~2.28.0
react-native-reanimated ~4.1.0
react-native-safe-area-context ~5.6.0
react-native-screens ~4.16.0
zustand ^4.5.4
@react-native-async-storage/async-storage ~2.2.0
```

---

## Folder structure

```
/app                              # Expo Router screens
  _layout.tsx
  index.tsx                       # Home / Dashboard
  projects.tsx                    # Saved projects list
  library.tsx                     # Equipment catalog
  workspace/[projectId].tsx       # Diagram builder
  results/[projectId].tsx         # Simulation results
  presentation/[projectId].tsx    # Customer presentation
/src
  components/
    ui/                           # Button, Card, BottomSheet, InputField
    workspace/                    # WorkspaceCanvas, GridLayer, EquipmentNode,
                                  # Pin, ConnectionLine, SelectionOverlay,
                                  # EquipmentSymbols (SVG library)
    library/                      # EquipmentPalette, EquipmentCard,
                                  # EquipmentEditorSheet
    simulation/                   # ResultsCard, ValidationPanel,
                                  # AssumptionsEditor
  data/                           # equipmentLibrary, templates,
                                  # defaultAssumptions, pinTemplates
  engine/                         # electricalFormulas, connectionRules,
                                  # validationEngine, simulationEngine
                                  # — all pure TypeScript, easy to unit test
  store/                          # projectStore (Zustand)
  theme/                          # colors, spacing, radii, fontSize
  types/                          # equipment.ts, project.ts, simulation.ts
  utils/                          # grid (snap-to-grid), ids, math (formatters)
```

The split between **engine** (pure logic) and **components** (UI) is deliberate so calculations and validation can be unit-tested in isolation and reused for export/printing later.

---

## BOQ / BOM / Cost Estimate module

The app generates a full quantity takeoff and cost estimate directly from the workspace diagram. Tap **Estimate** in the workspace action bar, on the simulation Results screen, in the Presentation modal, or from any saved project on the dashboard.

### What it produces

- **BOM** — itemised material list (no prices), grouped by category, searchable.
- **BOQ** — quantity + cost table with editable unit costs, status chips (included / optional / excluded / owner-supplied / needs-verification), and per-row remarks tying the cost back to the workspace node or connection.
- **Manpower estimate** — 11 default roles (Project Manager, Site Engineer, Foreman, Electrician, Installer, Helper, Testing Engineer, Drafter, Admin, Electrical Engineer, Safety Officer) sized from panel count, battery count, connection count, system type, productivity factor, and site-difficulty factor. Each row supports manual override.
- **Cost Settings** — currency, tax mode (inclusive / exclusive / non-taxable) with configurable rate, markup/profit/overhead/contingency/discount, indirect-cost rates (PM, engineering, T&C, documentation, safety, tools, misc), flat allowances (mobilization, demobilization, delivery, permits), grid-scale, cable waste, mounting hardware waste, consumables allowance, labor productivity, site difficulty, working hours, default crew, validity days.
- **Customer presentation** — KPIs, inclusions, exclusions/add-ons, cost breakdown, assumptions, disclaimers.
- **Export preview** — customer proposal text, BOM CSV, BOQ CSV, complete JSON. Share via the OS share sheet. PDF/XLSX wired as TODOs (data layer is already in shape).
- **Revisions** — Draft, Revision 1, Revision 2... saved per project. Switch active revision from the Estimate Summary.
- **Workspace-change detection** — the estimate fingerprints the project; if the workspace changes, the screen prompts "Refresh from workspace".

### Auto-quantity takeoff rules

Implemented in `src/engine/materialTakeoffEngine.ts`:

- PV panels: from `series × parallel` (also flags `quantity ≠ series × parallel`)
- Inverters, charge controllers, batteries: one per node, multiplied by battery `quantity`
- Protection devices: one per node, plus one protection enclosure per system
- Cables: per connection, length = workspace pixel distance × `gridScaleMetersPerCell` + 0.5 m floor + waste factor. Material is chosen from the connection's electrical type (DC+/DC−/AC/Ground/Data).
- Cable lugs: 2 per connection
- Cable glands: 1 per equipment node (min 2)
- Mounting: rails (2 m per panel), mid clamps (`2 × (panels − rows)`), end clamps (`4 × rows`), splices (`panels ÷ 6`), L-feet (`2 × panels`)
- Grounding: 1 ground rod per inverter (min 1), 2 clamps per rod, 1 busbar, bonding jumpers
- Consumables: percentage allowance of the material subtotal + electrical tape, label set, cable ties

Every estimated cable shows the warning **"Cable lengths generated from workspace are estimates only. Verify actual site measurements before final quotation."**

### Engine modules (pure TS — easy to test)

```
src/engine/
  estimateEngine.ts            orchestrator
  materialTakeoffEngine.ts     project → CostItem[]
  laborEstimateEngine.ts       project → LaborItem[]
  costFormulaEngine.ts         direct/indirect/markup/tax math
  exportEstimateEngine.ts      BOM, BOQ, CSV, JSON, customer proposal
  customerSummary.ts           plain-English summary text
  fingerprint.ts               cheap change-detection hash
```

### Cost formulas (reference)

```
materialSubtotal  = Σ (qty × unitCost) for items that are included/auto/manual
laborSubtotal     = Σ (workers × dailyRate × workingDays × siteDifficulty)
toolsSubtotal     = Σ (qty × rate × duration)
directCost        = materialSubtotal + laborSubtotal + toolsSubtotal
overhead          = directCost × overheadRate
projectManagement = directCost × projectManagementRate
engineering       = directCost × engineeringRate
testing           = directCost × testingCommissioningRate
contingency       = directCost × contingencyRate
markup            = subtotalBeforeMarkup × (markupRate + profitRate)
discount          = subtotalBeforeDiscount × discountRate
taxExclusive      = base × rate            (grand = base + tax)
taxInclusive      = base − base/(1+rate)   (grand = base)
costPerWatt       = grandTotal / totalPVW
costPerKw         = costPerWatt × 1000
```

### Validation warnings

The engine emits typed warnings keyed by code so the UI can react:

| Code | Severity | When |
|---|---|---|
| `WORKSPACE_HAS_ERRORS` | error | Validation engine has blocking errors |
| `EMPTY_WORKSPACE` | error | No equipment placed |
| `NO_CONNECTIONS` | warning | Nodes but no wires |
| `ZERO_UNIT_COST` | warning | Any included material has unit cost 0 |
| `ZERO_LABOR_RATE` | warning | A labor row has daily rate 0 |
| `TAX_DISABLED` | info | Tax mode set but rate is 0 |
| `CABLE_LENGTH_ESTIMATE` | info | Always — reminder to verify on site |

### Default sample data

All material and labor prices in `src/data/materialPriceDatabase.ts` and `src/data/laborRateDatabase.ts` are **placeholder values**. The Cost Settings sheet and per-row inline editors let the installer override every figure for the local market.

Disclaimers printed in the customer view and export preview:

- This estimate is for preliminary budgeting only.
- Final quotation must be verified based on actual site inspection, supplier quotation, and approved design.
- Cable lengths and consumables are estimated unless manually verified.
- Tax, markup, and labor rates are user-configurable.

### Estimate tests

`npm test` runs two suites — the simulation engine tests plus 15 estimate scenarios:

1. Grid-tie estimate has positive direct cost and tax applied
2. Hybrid estimate prices battery materials
3. Off-grid estimate includes mounting and grounding allowances
4. Missing unit price surfaces `ZERO_UNIT_COST`
5. Empty workspace triggers `EMPTY_WORKSPACE`
6. Tax exclusive math: `grand = base + base × rate`
7. Tax inclusive math: `tax = base − base/(1+rate)`
8. Non-taxable returns zero tax
9. Markup + overhead applied at expected magnitudes
10. Owner-supplied items excluded from subtotal
11. Optional items excluded from subtotal
12. Cable length warning is always raised
13. Cable takeoff produces meaningful lengths
14. `costPerWatt = grandTotal / totalPVW`
15. Fingerprint changes when project changes

---

## Features

### Home / Dashboard
- Big "Create new simulation" CTA and quick access to the equipment library and saved projects.
- One-tap **templates**: Direct/Grid-Tie, Hybrid, Off-Grid, PV+UPS, PV+Battery, Custom — each builds a pre-wired project that passes validation.
- Recent projects with last-edited timestamps.

### Workspace / Diagram Builder
- Polished CAD-style canvas with a two-tier grid (minor every 20 px, major every 100 px).
- Snap-to-grid by default; grid + label toggles.
- Pan/zoom via nested scroll views — works inside Expo Go on every device.
- Tap to select; selected nodes show a directional nudge bar for grid-snapped moves and four-way rotation.
- Equipment palette (bottom sheet) with category tabs; tap an item to drop it.
- **Connect mode**: tap a pin → tap a compatible pin. Wires are drawn as orthogonal single-line-diagram paths, colour-coded by carrier (DC+, DC−, AC, neutral, ground, data).
- Per-pin error banner explains *why* a connection was rejected ("DC cannot connect directly to AC — insert an inverter or UPS").
- Tap a wire to delete it; tap empty space to clear selection.
- Bottom action bar: Add, Connect, Parameters, Validate (with live badge count), Run, Present.

### Equipment Library and Editor
- 36 cataloged definitions across PV modules (mono / poly / bifacial / thin film / custom), inverters (hybrid / grid-tie / off-grid / UPS / direct), MPPT/PWM charge controllers, six battery chemistries, ten protection devices, AC/DC loads, grid sources, generators, meters, combiner boxes, and distribution panels.
- The Equipment Editor sheet exposes **every** field from the spec, including manufacturer, Vmp/Imp/Voc/Isc, MPPT range, DoD/efficiency, breaker poles, etc. Dynamic forms render the right fields per category.

### Validation Engine
Pure, testable rules in `src/engine/validationEngine.ts`. Blocks `Run` on:
- Missing PV / inverter / battery / load (by system type).
- Hybrid/off-grid/UPS missing battery; PV+Battery missing charge controller.
- Incompatible pins (DC↔AC, polarity reversal, ground misuse).
- PV string Vmp outside inverter MPPT range; PV Voc above max DC input.
- PV power or Isc exceeding inverter/controller limits.
- Battery voltage mismatch vs inverter/controller.
- Floating required pins.

Warnings (non-blocking) cover:
- Mild PV oversizing (≤130 % of inverter rating).
- Charge controller PV oversizing.
- Undersized protection (continuous × 1.25 rule).
- UPS-typed system without a UPS unit.

### Simulation Engine
Pure formulas in `src/engine/electricalFormulas.ts`, orchestrated by `simulationEngine.ts`:

```
totalPVW          = Σ ratedWp × quantity × (1 + bifacialGain/100)
stringVoltageVmp  = Vmp × seriesCount
stringVoltageVoc  = Voc × seriesCount
arrayCurrentImp   = Imp × parallelCount
arrayPowerW       = stringVmp × arrayImp
inverterOutputW   = min(pvIn × η_inverter, ratedAcOut)
batteryWh         = nominalV × Ah × quantity
usableWh          = batteryWh × DoD × η_rt
backupHours       = usableWh / loadW
loadCurrentA (AC,1Ø) = P / (V × pf)
loadCurrentA (AC,3Ø) = P / (√3 × V × pf)
loadCurrentA (DC)    = P / V
suggestedBreakerA    = continuousA × 1.25
estimatedPVOutputAtTime = totalPVW × irradianceFactor × systemEfficiency
```

Time-of-day output is computed for 6/8/10/12/14/16/18 by default and rendered as a bar chart in the results screen. Customers see one selected hour at the top.

Loss factors (system efficiency, temperature, soiling, cable, derating) are user-editable in the **Assumptions** sheet on both the workspace and the results screen.

### Results Screen
- Pass/Block badge based on validation.
- Full data tables: PV array, inverter, battery, loads, protections, system output.
- Hourly generation bar chart.
- Per-load protection suggestion with ✓ / ⚠ / "no breaker placed" annotation.
- Customer-friendly summary paragraph.
- Adjust-assumptions sheet right on the page.

### Presentation Mode
- Customer-ready layout: headline KPIs (system size, peak output, backup time, efficiency), system-type-specific benefit bullets, the live diagram, an equipment list, and a plain-English summary.
- Single "Back to editor" exit, with a warning banner if there are unresolved errors.

---

## Known Expo Go limitations and design choices

These choices keep the app fully runnable inside Expo Go without ejecting:

1. **Drag-by-finger on the canvas** is handled via a **nudge-bar** on the selected node rather than a free pan-drag. A continuous gesture-driven drag inside a `ScrollView` fights the scroller on some Android builds; the nudge bar always works and still snaps to grid. To re-enable free drag, swap `EquipmentNode` overlay for a `Gesture.Pan()` handler — straightforward upgrade once you move to a dev client.
2. **Pan/zoom** uses nested `ScrollView`s instead of a pinch-zoom gesture, which would need either Reanimated worklets or a native module to feel smooth. Pinch-zoom is a TODO for the dev-client build.
3. **Project persistence** is in-memory (Zustand). The store is structured so you can drop `zustand/middleware`'s `persist` with an `AsyncStorage` engine when you move past Expo Go's in-memory limits.
4. **Modal `BottomSheet`** is a stock `Modal` + scrim + sliding view. Libraries like `@gorhom/bottom-sheet` work, but they pull in Reanimated worklets that have had spotty Expo Go support; this version is dead simple and works on every device.
5. **PDF / image export** for the presentation is not wired in — `expo-print` or a similar plugin can be added in a custom dev client.
6. **`Alert.prompt`** for renaming projects is iOS-only; on Android, the rename action is a no-op (the editor still lets you rename equipment inline). A small custom prompt modal can be added easily.

---

## How to switch to a development build later

When you outgrow Expo Go (e.g. you want a native gesture handler for pinch-zoom, or PDF export, or persistent encrypted storage):

```bash
# 1. install the dev-client
npx expo install expo-dev-client

# 2. configure EAS
npm install -g eas-cli
eas login
eas build:configure

# 3. build a development client for your platform
eas build --profile development --platform android   # or ios

# 4. install the resulting APK / TestFlight build on your device

# 5. start Metro with --dev-client
npx expo start --dev-client
```

Most of this app's behaviour will not change — only the workspace gestures and any optional native modules will activate.

---

## Testing scenarios covered

The test harness (`npm test`) and the in-app `INVALID_EXAMPLES` set explicitly cover:

- Missing battery in a hybrid system → blocking `MISSING_BATTERY` error.
- PV string voltage exceeds inverter MPPT or Voc → `VOLTAGE_OUT_OF_RANGE` / `OVERVOLTAGE`.
- Battery voltage mismatch between bank and inverter/controller → `BATTERY_VOLTAGE_MISMATCH`.
- DC directly wired to AC → `INCOMPATIBLE_PINS` with a customer-readable hint.
- Missing load on a system type that requires it → `MISSING_LOAD`.
- Unconnected required pins → `FLOATING_PIN` warnings.
- Undersized protection device → `BREAKER_UNDERSIZED` warning with the suggested value.
- Three-phase load current using `P / (√3 × V × pf)`.
- Single-phase load current using `P / (V × pf)`.
- Time-of-day output: noon should beat dawn for any non-zero array.

---

## Roadmap (post-Expo-Go)

- Free-drag and pinch-zoom on the canvas using Gesture Handler + Reanimated worklets.
- Persistent storage via `AsyncStorage` (already in the dependency list).
- PDF / share-sheet export of the presentation.
- Cable-sizing recommendations alongside breaker sizing.
- Per-string MPPT modelling and per-month irradiance profile.
- Cloud sync with a small backend.

---

## License

MIT (or whatever your team prefers — pre-fill before publishing).
