# FX Devices gallery

The static site reads `fx-devices/gallery/index.json` and fetches one preview at a time. Browser canvas previews replay drawing operations from the FX Devices smoke host with sample values. Text and drawing primitives are approximations of the native renderer. Native painters use WebP renders. Editor layouts and panels that need unavailable host data use simplified, ordered control maps. Live demos reuse the device registry.

To refresh the catalog on Bryan's Mac, run these commands from the website root with a trusted FX Devices checkout. They use Python, uv, cwebp, the local FXD Effects parameter exporter and existing preview builds. The gallery does not need these dependencies to run.

```sh
export REAPER_ROOT="$HOME/Library/Application Support/REAPER"
export FXD_ROOT="$REAPER_ROOT/FX Devices GITHUB/BryanChi-FX-Devices"
export GALLERY_OUT="$(mktemp -d)"
uv run --with lupa tools/gallery-draw.py "$FXD_ROOT"
DUMP_TSV=1 "$FXD_ROOT/Native Plugins/FXD Effects/target/release/examples/dump_defaults" > "$GALLERY_OUT/defaults.tsv"
uv run --with lupa tools/gallery-draw.py "$FXD_ROOT" --dblclick="$GALLERY_OUT/defaults.tsv"
python3 tools/build-gallery.py
node tools/gallery-check.js
```

The second pass uses the smoke runner's parameter import and stops before the double-click tests. Check the catalog diff for changed names and stale files. Review new previews for incorrect matches, empty controls and unintended text before publishing. The gallery includes scripted layouts and factory editor layouts. Personal presets and downloaded community submissions are excluded.

## After each FXD layout batch

Run `python3 tools/gallery_batch.py "/path/to/FXD Layouts 100"` with the new batch directory, then `node tools/gallery-check.js`. Each verified row of progress.json supplies a slug, name and vendor. Use a clean FXD panel capture at slug/live.png with sample settings. Keep personal data, manufacturer artwork and unverified layouts out of the website. Review the diff and publish only the intended gallery changes. Check the deployed index and new WebP files. Full builds also pick up these batches under REAPER_ROOT.

## Creation dates

The gallery sorts by the first recorded addition of each FXD layout source. Both import paths preserve existing `madeAt` timestamps across preview updates. The importer reads FXD Git history from main and HEAD and uses source file creation time for local-only layouts. For batches outside REAPER_ROOT, set FXD_ROOT to the FX Devices checkout. To fill missing dates without changing previews, set FXD_ROOT and run `python3 tools/gallery_dates.py`, then `node tools/gallery-check.js`.
