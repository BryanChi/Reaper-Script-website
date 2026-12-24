// Scripts the installer and the in-app updaters can download through /api/scripts.
// Files come from each product's GitHub repo, fetched server-side (GITHUB_TOKEN when the repo is
// private), so the repo can be private while license and trial holders still download.

module.exports = {
	'vertical-fx-list': {
		name: 'Vertical FX List',
		// what PayPal must have charged (USD) before /api/paypal/webhook issues a key
		price: '89.00',
		description: 'FX chains, sends and containers next to every track.',
		owner: 'BryanChi',
		repo: 'Vertical-FX-List',
		branch: 'main',
		// where the files go, relative to the REAPER resource folder
		installDir: 'Scripts/CoolReaperScripts/Vertical FX List',
		// the action users run; installed under a release name
		mainScript: { from: '[DEV] CRS_Vertical FX list.lua', to: 'CRS_vertical fx list.lua' },
		// repo paths that are never sent (prefix match)
		exclude: ['README', 'LICENSE', 'Vertical FX List Resources/plugin_select_counts.txt'],
		// installed only when missing, never overwritten by an update
		userData: ['style_presets_USER.lua', 'fx_favorites.txt'],
		// extstate section the script reads its license key and email from
		licenseSection: 'FXD_Vertical_FX_List_License',
		// where the Script Manager's Buy button goes
		buyUrl: 'https://www.coolreaperscripts.com/pricing#vertical-fx-list'
	},
	'fx-devices': {
		name: 'FX Devices',
		price: '93.00',
		description: 'Plugin devices, modulation and layouts for every FX on a track.',
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		// same places ReaPack uses, so a ReaPack install is updated in place and the script finds
		// its JSFX at "Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs"
		installDir: 'Scripts/FX Devices',
		// only these repo paths are sent (prefix match); the rest of the repo is other projects
		include: ['BryanChi_FX_Devices/'],
		// repo paths installed somewhere other than installDir (relative to the REAPER resource folder)
		routes: [{ from: 'BryanChi_FX_Devices/FXD JSFXs/', to: 'Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs/' }],
		// installed as "CRS_FX Devices.lua" (bryan, 2026-11-03: the Actions list shows CRS_ names). The
		// repo file keeps its name. A Script Manager from 3.18 (client 8) turns the old installed file
		// (oldMain) into a small one that opens the new one, so toolbar buttons and shortcuts made for
		// it keep working; older Managers get the old name (see forPlatform).
		mainScript: { from: 'BryanChi_FX_Devices/BryanChi_FX Devices.lua', to: 'BryanChi_FX_Devices/CRS_FX Devices.lua' },
		oldMain: 'BryanChi_FX_Devices/BryanChi_FX Devices.lua',
		exclude: ['BryanChi_FX_Devices/src/FX_Adder_Cache/fx_category_cache.lua', 'BryanChi_FX_Devices/src/FX_Adder_Cache/plugin_select_counts.txt'],
		userData: [
			'BryanChi_FX_Devices/src/FX Default Values',
			'BryanChi_FX_Devices/src/Keyboard Shortcuts.ini',
			'BryanChi_FX_Devices/src/ThemeColors.ini',
			'BryanChi_FX_Devices/src/FX_Adder_Cache/fx_favorites.txt',
			// people make and reorder their own shapes here: a shape already on disk is never replaced
			'BryanChi_FX_Devices/src/LFO Shapes',
			'BryanChi_FX_Devices/src/Envelope Shapes'
		],
		// shipped files people edit in the layout editor: when an update changes one they changed too,
		// the Script Manager asks whether to keep theirs or take the new one
		askIfChanged: [
			'BryanChi_FX_Devices/src/FX Layouts/',
			'BryanChi_FX_Devices/src/Layout Editor Item Styles/',
			'BryanChi_FX_Devices/src/FX Layout Plugin Scripts/'
		],
		licenseSection: 'CRS_FX_Devices_License',
		// main is an old build without the license check: only published releases are served
		releasesOnly: true,
		buyUrl: 'https://www.coolreaperscripts.com/pricing#fx-devices',
		// installers before the Script Manager (3) can't put the JSFX in the Effects folder
		minClient: 3,
		// JSFX that are their own items (FXD_JSFX below): Script Managers from 3.11 (5)
		// leave them out of an FX Devices install and only update the ones already on disk. The JSFX
		// FX Devices itself runs on (Macros, Container Macros, the splitters, Analyzer, Gain Reduction
		// Scope, ReSpectrum, RackMixer, Clash Finder, the .jsfx-inc files) always come with it.
		optional: [],
		// the FXD Macros CLAP comes with FX Devices where there's a build of it (Script Managers from
		// 3.13 put it in the CLAP folder): FX Devices' track and container modulators run in it, so it
		// isn't optional. A release without a platform's build just installs FX Devices there (the
		// include matches nothing); FX Devices' own include and routes on any other platform.
		platforms: {
			mac: fxdWithMacros('CLAP/macOS/', 'FXD Macros.clap/', 'UserPlugins/macOS/'),
			win64: fxdWithMacros('CLAP/Windows/', 'FXD Macros.clap', 'UserPlugins/Windows/'),
			linux: fxdWithMacros('CLAP/Linux/', 'FXD Macros.clap', 'UserPlugins/Linux/'),
			default: {}
		}
	},
	'prism-eq': {
		name: 'Prism EQ',
		// a CLAP plugin (the JSFX is discontinued): the Script Manager lists plugins in their own
		// section, as cards with a preview, like the JSFX
		kind: 'clap',
		preview: '/assets/Previews/prism-eq.png',
		// no license: anyone can install it, nothing is stamped
		free: true,
		description: 'A free 16-band EQ: any band can go dynamic, spectral, saturated or mid/side. A CLAP plugin with its own window.',
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		releasesOnly: true,
		// the Script Manager keeps its notes (version.txt, manifest) in installDir; the plugin goes in
		// the user's CLAP folder, and its VST3 (Script Managers from 3.14) in the VST3 folder
		installDir: 'Scripts/CoolReaperScripts/Prism EQ',
		platforms: clapPlatforms('FXD Prism EQ', { vst3: true }),
		// the discontinued JSFX: deleted once the plugin is in (FX Devices' copy and the website download)
		replaces: ['Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs/FXD Prism EQ.jsfx', 'Effects/FXD Prism EQ.jsfx'],
		pageUrl: 'https://www.coolreaperscripts.com/prism-eq',
		// Script Managers before 3.13 (6) can't install plugins
		minClient: 6
	},
	'fxd-waveshaper': {
		name: 'Waveshaper',
		kind: 'clap',
		description: 'A 16-point waveshaper with an analog stage, from warm saturation to wavefolding, with eight built-in modulators.',
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		releasesOnly: true,
		// FX Devices' license or trial, for the download and inside the plugin (it reads FX Devices' saved license)
		licenseOf: 'fx-devices',
		installDir: 'Scripts/CoolReaperScripts/FXD Plugins/Waveshaper',
		platforms: clapPlatforms('FXD Waveshaper'),
		minClient: 6
	},
	// FX Devices' effects as native CLAP plugins (Rust, one bundle: Compressor, Delay, Limiter, Waveshaper and
	// the rest, each with FX Devices' built-in modulators). FX Devices' license or trial, for the download and
	// inside the plugins: without one the audio passes through. The release build leaves the held ones out
	// (FX Devices' Native Plugins/FXD Effects/src/lib.rs: HELD). Its Waveshaper replaces the C++ one above,
	// which never shipped.
	// Its own purchase too (bryan, 2026-11-20: $59 for people who don't need FX Devices): an FXD Effects
	// license or trial unlocks the effects and Prism EQ+ only, and FX Devices' license or trial unlocks
	// them as before (acceptsLicenseOf: store.js takes those keys for this product). The plugins read
	// this license's ExtState section first, then FX Devices' (shared/fxd_license.h).
	'fxd-effects': {
		name: 'FXD Effects',
		kind: 'clap',
		price: '59.00',
		description: '35 FX Devices effects as native plugins: dynamics, drive, filters, modulation, delays and reverbs, repair and utility, each with built-in modulators. Prism EQ+ included.',
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		releasesOnly: true,
		acceptsLicenseOf: ['fx-devices'],
		licenseSection: 'CRS_FXD_Effects_License',
		buyUrl: 'https://www.coolreaperscripts.com/fxd-effects#buy',
		pageUrl: 'https://www.coolreaperscripts.com/fxd-effects',
		installDir: 'Scripts/CoolReaperScripts/FXD Plugins/FXD Effects',
		platforms: clapPlatforms('FXD Effects'),
		minClient: 6
	},
	// Prism EQ+: Prism EQ's source built with PRISM_PLUS (creative shapes, analog models, custom dynamics
	// curves, band LFOs). FXD Effects' or FX Devices' license or trial, for the download and inside the plugin:
	// without one the audio passes through. CLAP only (no VST3 build yet). Ships from FX Devices 1.0 beta 14.1.
	'prism-eq-plus': {
		name: 'Prism EQ+',
		kind: 'clap',
		description: 'Prism EQ plus creative filter shapes, analog models per band, drawn dynamics curves and band LFOs.',
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		releasesOnly: true,
		// part of FXD Effects (bryan, 2026-11-20): its license, or FX Devices' (which FXD Effects takes too)
		licenseOf: 'fxd-effects',
		installDir: 'Scripts/CoolReaperScripts/FXD Plugins/Prism EQ+',
		platforms: clapPlatforms('FXD Prism EQ+'),
		minClient: 6
	}
};

// FX Devices with the FXD Macros CLAP of one platform (dir: CLAP/<platform>/ in FX Devices' repo; file:
// the bundle folder on macOS, one file on Windows and Linux) into the user's CLAP folder, and the FXD UI
// REAPER extension (ext: UserPlugins/<platform>/ in the repo, from "Native Plugins/stage.sh": the
// binary, reaper_fxd_ui.dylib / reaper_fxd_ui-x64.dll / reaper_fxd_ui-x86_64.so, and its "FXD UI"
// folder) into REAPER's UserPlugins, where REAPER loads it from its next start. Until a release has
// that folder (the extension is held by "Native Plugins/FXD UI/.no-release") the include matches
// nothing. Any Script Manager from 3 takes it (a plain path in the resource folder); on Windows a
// loaded DLL is moved aside to .old and replaced (PlaceDownload).
function fxdWithMacros(dir, file, ext) {
	return {
		include: ['BryanChi_FX_Devices/', dir + file, ext],
		routes: [
			{ from: 'BryanChi_FX_Devices/FXD JSFXs/', to: 'Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs/' },
			{ from: dir, to: '{CLAP}/' },
			{ from: ext, to: 'UserPlugins/' }
		]
	};
}

// The CLAP plugins' builds, per platform, from FX Devices' repo (CLAP/<platform>/, built by
// "Native Plugins/stage.sh"), installed in the user's CLAP folder ('{CLAP}/'; the Script Manager
// knows where that is). The Script Manager says which platform it runs on: a platform without a
// build doesn't get the plugin, and a plugin only shows once the newest release has its build
// (inRelease), so nothing is offered before it's released.
//   mac: a .clap bundle (a folder, universal arm64 + x86_64)   win64: one .clap file (x64)
// With vst3, the same plugin's VST3 (VST3/<platform>/, also from stage.sh) comes along, into the
// user's VST3 folder ('{VST3}/'), for Script Managers that know that folder (VST3_CLIENT): one card,
// both formats. Its files come from the release like the rest, so a release without the VST3 build
// just installs the CLAP.
//   mac: a .vst3 bundle (universal)   win64: a .vst3 bundle folder (Contents/x86_64-win/<name>.vst3)
const VST3_CLIENT = 7;
// Script Managers from 3.18: a main script installed under a new name (oldMain), the old file kept
// as one that opens it
const RENAME_CLIENT = 8;
function clapPlatforms(name, opts) {
	const mac = 'CLAP/macOS/' + name + '.clap/';
	const win = 'CLAP/Windows/' + name + '.clap';
	const vst3 = !!(opts && opts.vst3);
	return {
		mac: {
			include: [mac],
			routes: [{ from: 'CLAP/macOS/', to: '{CLAP}/' }],
			inRelease: mac + 'Contents/MacOS/' + name,
			installedFile: '{CLAP}/' + name + '.clap/Contents/MacOS/' + name,
			vst3: vst3 ? {
				include: ['VST3/macOS/' + name + '.vst3/'],
				routes: [{ from: 'VST3/macOS/', to: '{VST3}/' }],
				installedFile: '{VST3}/' + name + '.vst3/Contents/MacOS/' + name
			} : undefined
		},
		win64: {
			include: [win],
			routes: [{ from: 'CLAP/Windows/', to: '{CLAP}/' }],
			inRelease: win,
			installedFile: '{CLAP}/' + name + '.clap',
			vst3: vst3 ? {
				include: ['VST3/Windows/' + name + '.vst3/'],
				routes: [{ from: 'VST3/Windows/', to: '{VST3}/' }],
				installedFile: '{VST3}/' + name + '.vst3/Contents/x86_64-win/' + name + '.vst3'
			} : undefined
		}
	};
}

// A product as one platform gets it: its platform's include, routes and files over the rest. null
// when it has no build for that platform (or the client didn't say which it is). The client's
// generation decides whether a plugin's VST3 comes along (older Script Managers don't know '{VST3}').
// Script Managers from 3.19: products with their own license that also take another's (acceptsLicenseOf:
// FXD Effects takes FX Devices'). Older Managers know only licenseOf, so they get FXD Effects (and Prism
// EQ+) as FX Devices' plugins, as before: an FX Devices key works there, an FXD Effects key needs 3.19.
const SHARED_LICENSE_CLIENT = 9;
function forPlatform(product, platform, client) {
	if ((Number(client) || 0) < SHARED_LICENSE_CLIENT) {
		if (product.acceptsLicenseOf) {
			product = Object.assign({}, product, { licenseOf: product.acceptsLicenseOf[0] });
			delete product.acceptsLicenseOf; delete product.licenseSection; delete product.price; delete product.buyUrl;
		} else if (product.licenseOf && module.exports[product.licenseOf] && module.exports[product.licenseOf].acceptsLicenseOf) {
			product = Object.assign({}, product, { licenseOf: module.exports[product.licenseOf].acceptsLicenseOf[0] });
		}
	}
	// a main script renamed at install (oldMain): Managers before 3.18 keep the old name, since they
	// would leave the old file next to the new one and take that for a developer's checkout
	if (product.oldMain && (Number(client) || 0) < RENAME_CLIENT) {
		product = Object.assign({}, product, { mainScript: { from: product.mainScript.from, to: product.oldMain } });
		delete product.oldMain;
	}
	if (!product.platforms) return product;
	// platforms.default: what every other platform (and a Manager that doesn't say) gets
	const build = (platform && product.platforms[platform]) || product.platforms.default;
	if (!build) return null;
	const out = Object.assign({}, product, build);
	delete out.vst3;
	if (build.vst3 && (Number(client) || 0) >= VST3_CLIENT) {
		out.include = (build.include || []).concat(build.vst3.include);
		out.routes = (build.routes || []).concat(build.vst3.routes);
		out.vst3InstalledFile = build.vst3.installedFile;
	}
	return out;
}
Object.defineProperty(module.exports, 'forPlatform', { value: forPlatform, enumerable: false });
Object.defineProperty(module.exports, 'clapPlatforms', { value: clapPlatforms, enumerable: false });

// FX Devices' own effects, each installable on its own from the Script Manager's JSFX section. They
// come from FX Devices' releases and need an FX Devices license or trial (licenseOf); one only shows
// once the newest release has its file (inRelease), so a JSFX still in development stays hidden.
const FXD_JSFX_DIR = 'BryanChi_FX_Devices/FXD JSFXs/';
const NOTE_TOOLS = FXD_JSFX_DIR + 'FXD Note Tools.jsfx-inc';
// [name, description, extra files, the file's name when it isn't the name: an effect renamed
// (bryan, 2026-11-20) keeps its file, id and install folder so installs and previews carry on]
const FXD_JSFX = [
	['Analog Drive', 'Six saturation circuits (tube, transformer, console and more), oversampled, with the bloom and sag of real gear.'],
	['Analog Filter', 'Five analog filter models (ladder, MS-20, SEM, diode, 303) that stay in tune at full resonance.'],
	['Audio To Notes', 'Turns the audio on a track into MIDI notes and CC in real time: drums to triggers, a voice to a synth line.', [NOTE_TOOLS]],
	['BBD Chorus', 'Chorus, flanger, vibrato and tremolo, run through a model of the bucket-brigade chips in the classic boxes.', null, 'Bucket Brigade'],
	['Compressor', 'One compressor, 24 models: from transparent digital to the feel of the classic analog units.'],
	['Kaleido Chorus', 'One chorus engine, eight flavors, from a classic two-voice chorus to an octave shimmer.'],
	['Note Echo', 'Repeats incoming notes in time, with pitch steps, strum and decay.', [NOTE_TOOLS]],
	['Note Generator', 'Makes notes on its own with four engines, from balls bouncing in a polygon to Euclidean rhythms.', [NOTE_TOOLS]],
	['Note Shaper', 'Rewrites incoming notes: filter them, snap them to a scale, add chord voices and more.', [NOTE_TOOLS]],
	['Patina', 'Analog character in nine modules, from a little warmth to gear falling apart.'],
	['Step Engine', 'An arpeggiator and a step sequencer in one, with five independent step lanes.', [NOTE_TOOLS]],
	['LoFi Noise', 'Layered vinyl, tape and electrical noise: hiss, crackle, hum and static, each with its own level.', null, 'Surface Noise'],
	['Beat Glitch', 'Stutters, reverses and tape stops on the beat grid, played from a tape loop.', null, 'Tape Glitch'],
	['Tape Machine', 'A whole tape machine: noise reduction, record EQ, tape saturation, wow and flutter.'],
	['Vintage Converter', 'The converters of a 1980s sampler: the aliasing, the bit depth and the steps they leave.', null, 'Vintage Sampler'],
	['Vintage Reverb', 'Six vintage reverbs, each modelled as the thing itself: room, hall, chamber, plate, spring and tape echo.', null, 'Vintage Space'],
	['Wow Flutter', 'The pitch wobble of old tape and vinyl transports, up to a tape stop.']
];

// Held back from the releases (bryan, 2026-10-24: new native FX Devices devices only ship once he
// says so): not offered, and an FX Devices install leaves their files out too. Take a name out of
// here to offer it again; one that isn't in FXD_JSFX then also needs its own entry there (or, for a
// file FX Devices itself runs on, taking it out of HELD_CORE is enough).
// (bryan, 2026-11-19: every effect ships, for license and trial holders: the effects held until then
// were Patina, Analog Drive, Tape Machine, Wow Flutter, Vintage Sampler, Vintage Space, Surface Noise,
// Analog Filter, Bucket Brigade, Tape Glitch, Compressor and Poise)
const HELD = new Set([]);
const HELD_CORE = ['Noise Splitter'];
for (const name of HELD_CORE) module.exports['fx-devices'].optional.push(FXD_JSFX_DIR + 'FXD ' + name + '.jsfx');

for (const [name, description, deps, stem = name] of FXD_JSFX) {
	const file = FXD_JSFX_DIR + 'FXD ' + stem + '.jsfx';
	module.exports['fx-devices'].optional.push(file);
	if (HELD.has(name)) continue;
	const id = 'fxd-' + stem.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	module.exports[id] = {
		name,
		kind: 'jsfx',
		// its FX Devices device, rendered from the layout script
		preview: '/assets/Previews/' + id + '.png',
		description,
		owner: 'BryanChi',
		repo: 'BryanChi-FX-Devices',
		branch: 'main',
		releasesOnly: true,
		licenseOf: 'fx-devices',
		include: [file].concat(deps || []),
		inRelease: file,
		installDir: 'Scripts/CoolReaperScripts/FXD JSFX/' + stem,
		routes: [{ from: FXD_JSFX_DIR, to: 'Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs/' }],
		includedIn: 'fx-devices',
		installedFile: 'Effects/FX Devices/BryanChi_FX_Devices/FXD JSFXs/FXD ' + stem + '.jsfx',
		// Script Managers before 3.11 (5) install every FX Devices JSFX with FX Devices
		minClient: 5
	};
}
// not offered on their own yet, and still left out of an FX Devices install
// Prism EQ's discontinued JSFX: never installed again
for (const name of ['Prism EQ', 'Algorithmic Reverb', 'ControlFreakDelay']) module.exports['fx-devices'].optional.push(FXD_JSFX_DIR + 'FXD ' + name + '.jsfx');
