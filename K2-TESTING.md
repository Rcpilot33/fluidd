# K2 dashboard and settings consolidation

Use Fluidd branch `k2-integration-testing` for the v1.38.3-rc.3 candidate based
on upstream v1.38.2. The production Fluidd branch is `k2`.

The complete UI includes Bed Assist, Global Carto Scan/Touch, Global No-Carto,
Material Z-offset editors, the Creality camera service, K2 Fans, and K2 Filament/CFS.
Capability markers: `k2-ui-overlay-support.txt` = 8 (legacy installer compatibility),
`k2-settings-api.txt` = 1 (native settings dialogs), and
`k2-device-cards-api.txt` = 1. Keep those files in future builds.

## Build and inspect

```sh
pnpm run lint --no-fix
pnpm run type-check
pnpm run test:unit --run
pnpm run circular-check
pnpm run build
python3 tools/package_k2_build.py
```

The resulting `fluidd.zip` contains compiled assets and Rcpilot33 release metadata.
`k2-build.json` records source provenance. The K2 test workflow performs these
checks and uploads the same ZIP as an Actions artifact without publishing a release.

For a development-only preview using simulated data and commands:

```sh
pnpm run dev
```

Open `/tools/k2-preview.html?cfs=4` on that development server. Set `cfs` to 0 through 4.
Use `?cfs=1&theme=light` for a light-mode preview of 86%, 9% and 21% remaining.
The preview never connects to a printer. Its source and sample data are not in the production entry.

## Install and test

Transfer the ZIP to an idle test printer using the matching K2-improvements branch:

```sh
sh features/fluidd/install.sh --archive /absolute/path/fluidd.zip --nocam
```

The installer also sets up the `k2_device` Moonraker bridge. Its GET status API
and notifications supply slot snapshots and percentages. Fan commands use
Moonraker G-code (`M106 P0/P1/P2` for Model/Case/Side). Load/Unload uses Creality's
native `feedInOrOut` command after validating both native and Klipper idle state.
Disconnected/stale data, empty/unknown slots, printing, paused state and repeat
movement requests are blocked. A sent command is not a physical completion claim.

On the test printer check:

- All three fan switches and sliders against Creality Print and touchscreen.
- External spool and CFS slot IDs, colors, materials, humidity, and empty slots.
- The external holder stays visible. Each unit shows A through D on one row.
- Changing units or replacing a spool clears the selection. Details is read-only.
- In both light and dark themes, check that Close is legible and dismisses
  Details without changing the selected spool.
- Selecting a slot sends no command. Load and Unload use feed and retract.
- Front opens by default. All and individual camera selections work until reload.
- The stock global Z-offset macro is hidden when Cartographer is configured.
- Print/pause guards, native-service disconnect/reconnect and firmware restart.
- Bed Assist and every installed offset dialog: open, adjust, save and cancel.
- Creality camera playback, existing layout persistence and mobile layout.
- Reinstall/update behavior and restoration of the saved previous UI.

Keep a backup of the current UI before installing a local archive. A manual
archive on the ordinary installer branch leaves the stable web updater configured.
Avoid Update All during testing. Installer branches with a matching test-release
manifest manage their pinned build separately and disable the web updater.

The highlight indicates the user's selection. The bridge reports auto-refill,
material, name, color, remaining percentage and unit humidity. Profile editing,
RFID refresh and changes to auto-refill are unavailable through this bridge.

## Promote

Earlier v1.37.x hardware checks with one CFS unit (repeat for new builds):

- All three fan controls and idle CFS Feed/Retract passed owner testing.
- Feed/Retract remained disabled during a print and while paused.
- The installed Z-offset editors and Bed Assist UIs worked.
- Camera playback and card reconnection worked after a power-cycle.

Four units and per-unit humidity were verified with simulated data. Physical
multi-unit testing was not performed. A Creality Print attempt reported XD0114;
the retry proceeded into printing. The initial transfer failure was not isolated.

The factory dashboard defaults place K2 Fans and K2 Filament / CFS in the right
column immediately after Console and before Jobs. Existing saved layouts keep
their card positions; reset the default layout to adopt the new factory order.

After hardware verification, merge the Fluidd changes into `k2`, bump version and
changelog, then tag that commit. The release workflow checks that the tagged
commit belongs to `k2`, packages the complete ZIP and publishes the normal release.
Promote the installer branch through `integration-testing` to `main` after the
combined Fluidd release is available, so new installations cannot fetch an older
release lacking the required capabilities. Keep the marker/API contract compatible
when making later Fluidd or bridge changes.


## Stable v1.37.5 validation

The owner upgraded a freshly installed K2 Plus through Fluidd's web updater,
with the existing K2-improvements backends unchanged. Bed Assist, global
stock-probe offsets, material offsets, dashboard, and macros worked. K2 cards
remained hidden without the bridge. After the rc.2 line-ending correction,
rerunning the old feature installers recognized the shared UI and preserved
v1.37.5-rc.2. Stable v1.37.5 contains the same functional UI.

The beta channel was used only to select the candidate ZIP. Stable users get
v1.37.5 through the existing stable updater. Testers can return the Fluidd
update-manager section to `channel: stable` after upgrading to v1.37.5.
