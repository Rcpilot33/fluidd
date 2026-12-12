# K2 dashboard and settings consolidation

Prepare v1.38.3 on `k2-integration-testing` from the tested v1.38.3-rc.6
dashboard based on upstream v1.38.2. The production Fluidd branch is `k2`.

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

The highlight indicates the user's selection. With the matching candidate bridge,
check the eye on RFID spools and the pencil on manual spools against the touchscreen.
Open another slot's details, editor and scan prompt without changing the selection.
Cancel each dialog before trying a write. Confirm the catalog includes local profiles.
Test Save with a manual spool and compare the result on the touchscreen.
Reset clears the form. Cancel keeps the saved assignment. Reset followed by
Save clears a manual assignment on the printer. Check that the spool face
stays the same color at low levels and the outer ring matches the percentage.
The circular arrow requests a physical RFID read only after confirmation.
Check for a clear path and an idle printer first. Auto-refill remains read-only.
Older bridges retain details and Load/Unload without offering scans or editing.

## RC3 filament checks · 2026-12-12

The owner confirmed all four checks on the K2 Pro (RC3) with one CFS unit.

| Check | Result |
| --- | --- |
| Clear a manual assignment with Reset and Save | Pass |
| Assign filament manually | Pass |
| Rescan an RFID tag | Pass |
| Load and unload filament | Pass |

## RC2 dual-CFS check · 2026-12-12

The owner confirmed that the dual-CFS interface passed on the K2 Plus
(RC2) running v1.38.3-rc.5. The screenshot showed 10% humidity for CFS 1
and 15% for CFS 2. With CFS 2 selected, slot 2A showed green Sunlu PETG
at 99% remaining. Slots 2B through 2D showed Empty / Unknown.

## Four-CFS display check · 2026-12-12

The screenshot showed all four tabs in one row with humidity readings of
10%, 15%, 15% and 15%. With CFS 3 open, both spool faces were black.
The rings showed 39% remaining for 3A (CR-ABS) and 13% for 3C (PETG).
The card showed the idle selection prompt with no spool selected.

## RC5 dashboard checks · 2026-12-12

| Check | Owner result |
| --- | --- |
| Fan controls | Pass |
| Bed Assist | Pass |
| Z-offset editors | Pass |
| Mobile layout | Pass |
| Front camera playback in Fluidd | Pass |

The owner power-cycled the printers while moving the CFS units. RC2 later
passed a separate reconnection check with the RC6 dashboard and old bridge.

When the replacement 3DO camera is available, verify live video from
Front and 3DO individually and together in All. Select 3DO, reload
Fluidd and verify that Front opens by default.

## RC6 release preparation · 2026-12-12

Load and Unload now send the selected slot revision when available. The
matching bridge checks it on receipt and rechecks the slot after querying
Klipper. Older clients can still send just the slot position. Both sides
must be updated for the new check to cover the time before receipt.

Local checks passed for lint, types, circular dependencies, 844 Fluidd
tests, 45 bridge and installer tests, the production build and the ZIP
packaging test. Simulated browser checks covered desktop and mobile,
legacy requests, slot replacement, printing and pause. The RC3 trial
installer passed a simulated RC5 upgrade, rollback and automatic recovery
after a failed health check. These results do not certify hardware behavior.

## RC6 compatibility and installer checks · 2026-12-12

With simulated printer data, the archived v1.37.6 bridge accepted all three
fan commands, Load and Unload. Given that bridge's status response, the RC6
preview displayed spool details and fan controls, sent the original movement
requests, and hid editing and RFID scans. The new spool revision check needs
both updated components. The published update path still needs an RC1 test.

The local installer tests used the saved stable v1.37.6 and RC6 ZIPs, a
temporary directory junction and simulated services. Fresh stable installation,
upgrading to the local RC6 ZIP, restoring the previous UI and bridge after a
forced failure, refusing a downgrade and refreshing the bridge alone passed.
Repeat with the published stable archive on hardware before rollout.

## Fluidd-only upgrade tests · 2026-12-12

Keep RC1 (K2Plus-E28C) unchanged until the stable release is public. Use
Fluidd's normal update button on RC1 with the existing K2 Improvements
installation. Leave the update source and channel alone. Verify the installed
version, reconnect, dashboard, printer controls and existing K2 features
before updating K2 Improvements. Keep RC3 on the matching RC6 UI and bridge.

The local simulation passed RC5 rollback, RC6 dashboard replacement, failed
page recovery and UI rollback. The dashboard replacement preserved the old
bridge and updater configuration and restarted no services.

On RC2 (K2Plus-20DE), the verified RC5 rollback restored v1.37.6 and its
original bridge. The dashboard-only installer then verified that same bridge,
nine positions and two CFS units before and after installing v1.38.3-rc.6.
No services restarted during the UI swap. Software Updates initially showed
v1.37.6 and subsequently showed v1.38.3-rc.6 as up to date.

The RC2 dashboard showed both CFS tabs, the original CFS 1 spool colors and
percentages, information icons and all three fan controls. The manual edit
and RFID scan controls were hidden. CFS 2 showed green Sunlu PETG in 2A
at 80% remaining and empty slots 2B through 2D.

The owner confirmed that all RC2 checks passed with the RC6 dashboard
and the original v1.37.6 bridge. These covered switching between CFS units,
viewing spool details, Load and Unload, all three fans, the front camera,
temperature readings, Bed Assist, the Z-offset editors and reconnection
after a power cycle. The published updater path remains to be tested on RC1.

## RC3 status check · 2026-12-12

RC3 (K2Pro-D72D) reported Fluidd v1.38.3-rc.6, a connected native
service and scanning available. The status command listed a manual spool
holder, RFID spools in 1A (ASA), 1B (black Hyper-PLA) and 1C (PETG-HS),
and 1D empty or unknown. The catalog returned 56 profiles and 249 colors.
The status command reads the UI version but does not verify the bridge checksum.

## RC3 idle filament checks · 2026-12-12

The owner confirmed all five checks on RC3 running Fluidd v1.38.3-rc.6.

| Check | Result |
| --- | --- |
| Load and unload an occupied spool | Pass |
| Assign filament manually to the Spool Holder | Pass |
| Change the selected holder's assignment and verify that Save clears the selection | Pass |
| Clear the Spool Holder assignment with Reset and Save | Pass |
| Open read-only RFID details | Pass |

## RC3 filament controls during a job · 2026-12-12

During print startup on v1.38.3-rc.6, Load and Unload stayed disabled with
1B selected. The owner confirmed that RFID rescanning was unavailable and
Save stayed disabled after choosing a profile and color in the Spool Holder
editor. The eye opened the read-only RFID details for 1A without changing
the selection from 1B.

The owner confirmed the same behavior with the print paused at 11%.
Load, Unload, RFID rescanning and Save remained disabled. The eye opened
the read-only details for 1C (Sunlu PETG-HS, 1% remaining). All five
filament checks passed during print startup and while paused.

## Local v1.38.3 release checks · 2026-12-12

The rebuilt RC6 ZIP matched the tested archive byte for byte (SHA256
`88aa5c63acfab61446ec61983bd093828ee596cb2a0340e3ce6484f5f8f4332b`).
The v1.38.3 build used the same dashboard source with the stable version.
Lint, type checking, circular dependency checks, 844 Fluidd tests, 51
bridge and installer tests, 117 migration tests, the production build
and the packaging test passed.

The local ZIP passed metadata, asset reference, file permission and
integrity checks. With a temporary v1.38.3 pin and simulated services,
the installer passed a fresh install, an upgrade from v1.37.6 and a
bridge update after a dashboard-only upgrade. An injected startup failure
restored the v1.37.6 UI, original bridge and configuration. These checks
used local files. Verify the published ZIP separately before changing the
installer pin.

## Promote

Earlier v1.37.x hardware checks with one CFS unit (repeat for new builds):

- All three fan controls and idle CFS Feed/Retract passed owner testing.
- Feed/Retract remained disabled during a print and while paused.
- The installed Z-offset editors and Bed Assist UIs worked.
- Camera playback and card reconnection worked after a power-cycle.

For v1.37.x, four units and per-unit humidity were verified with simulated
data. Physical dual-CFS testing followed on RC2 with v1.38.3-rc.5.
A Creality Print attempt reported XD0114. The retry proceeded into printing.
The initial transfer failure was not isolated.

The factory dashboard defaults place K2 Fans and K2 Filament / CFS in the right
column immediately after Console and before Jobs. Existing saved layouts keep
their card positions; reset the default layout to adopt the new factory order.

After hardware verification, confirm the version and changelog date, merge
the Fluidd changes into `k2` and tag that commit. The release workflow checks that the tagged
commit belongs to `k2`, packages the complete ZIP and publishes the normal release.
After publication, set the tag and minimum in `features/fluidd/stable-release.txt`
to v1.38.3 with the verified stable ZIP SHA256. This enables the v11 bridge
migration for printers that completed v10. Check both a fresh install and the upgrade from
v1.37.6, including a web UI update followed by the matching bridge update.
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
