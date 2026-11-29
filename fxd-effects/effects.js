/* FXD Effects page: the longer explanation and the picture for each effect's popup (index.html).
   Keyed by the name on the effect's button. Pictures: /fx-devices/img/effects/each/<slug>.webp,
   cut from the group pictures. */
window.FXD_EFFECT_INFO = {
  'FXD Compressor': [
    'One compressor with 24 models: clean digital, FET, opto, VCA, vari-mu and diode-bridge styles, plus voiced presets such as Vocal, Drum, Bus and Mastering. Color and Drive add the model\'s own saturation, and Mix blends in the dry signal for parallel compression.',
    'The transfer curve is drawn live, and you can switch it to a custom curve and drag up to eight points to make any shape. Upward mode raises quiet parts OTT-style without lifting silence. You also get a sidechain high-pass, stereo or mid-side operation, adjustable stereo link, a peak-to-RMS detector, and Auto Gain that you can lock at the level you like.'
  ],
  'FXD Transient Gate': [
    'A gate, expander and ducker in one, with range, ratio, hold and hysteresis so it opens cleanly without chattering. LEARN listens to your track and sets the threshold for you. The key can be the track itself or an external sidechain, with its own high and low pass, and Lookahead lets the gate open before the hit arrives.',
    'On top sits a transient shaper: Attack and Sustain push or soften the start and the tail of each hit, with their own times. A scrolling display shows the input, the output, the gate and the shaper working, so you can see what each setting does.'
  ],
  'FXD Limiter': [
    'A brickwall limiter whose true peak never goes over the Ceiling. An 8x oversampled detector catches peaks between samples, and Lookahead and Release set how it reacts. Auto Release keeps dense passages from pumping while single peaks still recover quickly.',
    'It meters integrated, short-term and momentary loudness, LRA and true peak, and shows how far you are from a target such as -14 or -23 LUFS. Three limiting styles are built in, and an optional clip stage before the limiter shaves peaks off for extra loudness.'
  ],
  'FXD Multiband': [
    'Splits the sound into up to six bands with phase-coherent crossovers, so the bands add back up flat. Every band has both downward compression above its threshold and upward compression below it, in the OTT style, with its own attack, release, range and gain.',
    'Everything is dragged right on the spectrum display. The All Bands controls (Depth, ratios, Tilt, Knee, times) move every band at once. Bands can be soloed, muted or bypassed, it works in stereo or mid-side, and an external sidechain can drive each band.'
  ],
  'FXD DeEsser': [
    'Takes the harshness out of s, sh, z and t sounds without making the voice lisp. In Voice mode the threshold follows the singer\'s own level, so the s in a quiet line is caught like the one in a loud line, and only sibilant sound triggers it, not bright vowels. Allround mode uses a fixed threshold for mixes, drums and cymbals.',
    'Pick where the reduction goes: the band only, the whole signal (Wide) or a spectral mode that dips only the offending frequencies. A 5.3 ms lookahead turns the gain down before the s arrives. Split and the listen buttons let you hear just the removed part to check you are not overdoing it.'
  ],
  'FXD Analog Drive': [
    'Six drive circuits: Tube, Transformer, Console, Fuzz, Push-Pull and Diode. Drive, Character and Asymmetry shape the distortion, Bloom lets the drive swell with the level, and Sag adds the soft give of a power supply under load. Antialiasing and oversampling keep the top end clean.',
    'Tilt, Low Cut and High Cut shape the tone around the drive. It runs linked, left/right or mid/side, with two stages (A and B) that can be set apart, and Mismatch makes the channels differ like real hardware. Auto Gain keeps the level steady while you push it, and you can lock it.'
  ],
  'FXD Waveshaper': [
    'Draw the distortion yourself: the shape is a graph of up to 16 points, each with its own bend. Overflow decides what happens past the edges (clip, fold or wrap), and Symmetry, Crush and Smooth reshape it further.',
    'Around the graph sits an analog stage: Emphasis, Bloom, Sag, Hysteresis and Slew make it react like a circuit rather than a fixed curve. It has oversampling, low and high cuts, a DC blocker, Auto Gain and Mix.'
  ],
  'FXD Patina': [
    'Nine character modules in one: drive, tape, wobble, digital, space, noise, filter, motion and glitch. Each has its own types, such as tube or fuzz drive, different tape speeds and cassette, vinyl or broken wobble, sampler or mu-law digital, room, plate, spring or echo space.',
    'Age turns all of them up together, so one knob takes a sound from fresh to worn out. Flux lets each module drift on its own for something that never sits still. You can switch modules on and off and change the order they run in.'
  ],
  'FXD Tape Machine': [
    'A whole tape machine: 30, 15 and 7.5 ips reel-to-reel, cassette and microcassette. The record side has its EQ (NAB or IEC), bias and calibration into a real magnetic hysteresis model, so saturation and compression come from the tape itself.',
    'Playback adds head bump, high-end loss, azimuth error and crosstalk. Print-through (with pre-echo), hiss, modulation noise, wear, age, wow and flutter are all there, plus Dolby B or dbx noise reduction, including the slight mistracking that gives it character.'
  ],
  'FXD Vintage Sampler': [
    'The converters of early samplers and drum machines: anti-alias filter, sample clock, bit depth and the reconstruction filter on the way out. Mode picks how the word is stored: classic sampler, raw, mu-law, A-law, float or corrupt.',
    'Bits, Rate and Drive set how crunchy it gets, and the Speed Trick re-creates sampling sped up and playing back slowed down. Jitter, ladder errors, bit errors and dropouts add the faults of real old converters, in stereo or mono.'
  ],
  'FXD Cycle': [
    'Follows the pitch of what comes in, cuts it into single cycles and plays them back with an oscillator, so any sound can be treated like a wavetable. Warp then bends each cycle: Bend, Sync (hard sync), Kink, Mirror, Quantize and Fold.',
    'Freeze holds one cycle and loops it in tune as a steady tone. Cycles, Transpose and Glide change how it follows the note, and Range and Sensitivity tune the pitch tracker to the source.'
  ],
  'FXD Pitch FM': [
    'Frequency modulation of the audio itself, locked to the note being played. A pitch tracker finds the note and the modulator follows it, so with ratios like 1:1 or 2:1 the new sidebands land on the note\'s own harmonics and stay in tune, from subtle shimmer to metallic or growling tones.',
    'Index, Ratio, Fine and Feedback shape the FM; Ring, AM and a sub oscillator add more colour. Scale Lock keeps everything in a key and scale you pick. Drum mode fires a pitched hit on each transient with its own decay.'
  ],
  'FXD Bass Enhancer': [
    'Psychoacoustic bass: it adds harmonics above the low end so your ear hears the bass note even on speakers that cannot play it, like laptops, phones and earbuds. Frequency sets where the bass starts and Intensity how much of the harmonics you add.',
    'Original Bass sets how much of the real low end stays, so you can keep it for big systems or remove it to save headroom. Listen plays only what it adds, and a ceiling limiter keeps the output from clipping.'
  ],
  'FXD Particles': [
    'Four parallel processors on one sound: Thick (a smooth body compressor), Bite (fast compression on everything above the low end, for attack), Air (a gentle high lift with soft saturation) and Sub (a resonant low band that you tune).',
    'Each part has its own amount, mix, width and on switch, and Listen plays any one of them alone. It is a quick way to make a sound fuller and more present without building a parallel chain yourself. Auto Gain keeps the level steady and can be locked.'
  ],
  'FXD Analog Filter': [
    'Five classic analog filter models: Moog-style ladder, MS-20, SEM, diode ladder and wah, each with its own character control, plus drive and oversampling. Each model responds to Cutoff, Resonance and Drive the way its hardware does.',
    'An envelope follower makes the filter react to how hard you play, and the LFO can sync to the tempo or run at audio rate for FM tones. A sixth model, TABLE, uses a wavetable frame, or any sound file you drop on it, as the filter shape.'
  ],
  'FXD Poise': [
    'An adaptive tone shaper. It keeps looking at the sound\'s broad tonal balance and gently evens it out toward a target curve, without changing the level. Several voices are built in (Natural, Warm, Air, Flat), or Learn takes the target from a reference track.',
    'Amount sets how hard it works; Focus and six Strength bands decide which frequencies it is allowed to touch. Transient lets attacks pass untouched, a key input can drive it from another track, and Delta plays only the change so you hear exactly what it does.'
  ],
  'FXD Sweep': [
    'Phaser, flanger, chorus and vibrato on one LFO, with Rate (free or synced), Depth, Center, Feedback, Stages and LFO shape. Stereo Spread moves the two channels apart for width.',
    'The display is a scrolling picture of the effect\'s response over time, and you can drag on it as a pad for Rate and Depth, so you see the sweep you are hearing.'
  ],
  'FXD Pitch Shifter': [
    'Shifts pitch by semitones and cents. The Clean engine is a high-quality phase vocoder that keeps partials intact; the Fast engine is a low-latency grain shifter for live use and characterful effects.',
    'Formant moves the voice\'s character on its own, or Keep Formants holds it in place so a shifted voice still sounds natural. Spread detunes the left and right channels apart, and Feedback sends the result back in for rising or falling cascades.'
  ],
  'FXD Kaleido Chorus': [
    'One chorus engine with eight flavours: Classic, Dimension, Ensemble, Tape, Swarm, Crystal, Liquid and Spin, from a subtle double to thick, shimmering clouds.',
    'Rate (free or synced), Depth, Delay, Voices and Spread set the movement; Feedback, Character, Tone and Low Cut shape the sound, and Width sets how wide it sits in the mix.'
  ],
  'FXD Bucket Brigade': [
    'Modulation through a model of a bucket-brigade delay chip, the heart of classic analog chorus pedals and synth choruses. Types: Chorus, Ensemble, Flanger, Thru-Zero Flanger and Vibrato, plus three amp tremolos (harmonic, bias and opto).',
    'Rate, Depth, Delay, Regen, LFO wave and Stereo Phase shape the movement. Grit, Clock Filter, Compander Noise and the number of BBD stages bring in the chip\'s own darkness, noise and character.'
  ],
  'FXD Wow Flutter': [
    'The transport of old machines moving the pitch: tape, cassette, vinyl, a broken motor, a dictaphone or a film projector. Wow is the slow drift and Flutter the fast waver, with Scrape, Drift, Randomness and Stereo for realism.',
    'Vinyl adds warp and off-centre wobble. Motor Drag and Motor Stalls make the motor struggle, and Stop with its stop and start times does full tape stops. Speed shifts the pitch like varispeed.'
  ],
  'FXD Auto Pan': [
    'Moves a sound across the stereo field (Pan) or moves its level (Tremolo) with one LFO. The shapes are sine, triangle, square, saw up or down, random and steps, with Smooth to round off the edges and Curve to linger at the sides or in the middle.',
    'Rate can be free or locked to the song. It can also move once per hit in the audio or per MIDI note. Split keeps the lows centred while the rest moves, and the display shows the sound\'s trail on a stereo stage that you can drag as a pad.'
  ],
  'FXD Frequency Shifter': [
    'Moves every frequency up or down by the same number of Hz. Unlike a pitch shifter, the harmonics stop being harmonic, so small shifts give a gentle beating or phasing and big ones turn sounds metallic and bell-like.',
    'Feedback through a delay gives spirals and barber-pole sweeps that keep rising or falling. In Mirror stereo mode the two channels shift opposite ways, and Stereo Phase makes slow shifts rotate around the speakers. It adds no latency.'
  ],
  'FXD Delay': [
    'A stereo delay with free or tempo-synced times (triplet and dotted too), in Stereo, Ping-Pong or Cross mode. Feedback goes up to 120% for self-oscillating echoes, held in check by a limiter.',
    'Everything in the feedback loop builds with every repeat: low and high cuts with resonance, drive into a Clean, Tape, Analog or Lo-Fi character, diffusion, modulation, pitch shifting, reverse and freeze. Ducking keeps the echoes out of the way while you play.'
  ],
  'FXD Vintage Space': [
    'Six vintage spaces: Room, Hall, Chamber, Plate, Spring and Tape Echo. When you switch type, the old one rings out while the new one takes over, so you can change it during playback.',
    'Pre-delay, Decay, Size, Damping, cuts, Diffusion and modulation shape the reverb, with ducking, freeze and a kill-dry switch. The spring has its own tension, drip and kick, and the tape echo has three heads, feedback, tone and saturation.'
  ],
  'FXD Shimmer': [
    'A shimmer reverb whose shimmer grows from inside the reverb\'s feedback loop, so the harmonics climb naturally through the tail instead of sounding like a pitch shifter pasted on top. Two pitch voices (A and B) set the intervals.',
    'Harmonics, Grit and Ring add more colour, Motion keeps the tail moving, and Freeze holds it as a pad. Decay, Size, Tone, Pre-delay, Low Cut and Width shape the space itself.'
  ],
  'FXD Imprint': [
    'A convolution reverb whose impulse response is alive. Load any sound file as the IR, pick a built-in room (hall, room, cathedral, plate), or capture one live from the input or a sidechain. Four IRs sit on the corners of a morph pad, and Dynamics moves between them with how hard you play.',
    'Every control that shapes the IR can move without clicks: start, length, reverse, fade, pitch, stretch, decay per band, shape, freeze and scrub, repeats, and tuning to a note. That makes it a sound-design tool as much as a reverb.'
  ],
  'FXD Tape Glitch': [
    'Tape tricks on the beat grid: stutter, reverse, tape stop, tape start, half and double speed, gate and glide. Chance and per-trick weights decide what happens and how often; Size, Feel, Swing and Vary set the timing.',
    'Lock and Seed repeat a pattern you like exactly, and Trigger and Hold let you play the tricks live. The repeats, stop curve, glide and gate length are all adjustable, and Fade keeps the cuts click-free.'
  ],
  'FXD Splinter': [
    'Cuts a sound into parts (for example hit, tone and noise, or frequency bands) and sends each part through its own lane, where it can be delayed by beats, echoed, reversed, smeared, panned and levelled on its own.',
    'Scatter gives each lane a new random delay on every hit, on the grid, so one loop turns into new grooves. Other modes play the parts in steps, with Chaos, Density and Pitch, and can mix in up to four extra sounds.'
  ],
  'FXD Dereverb': [
    'Takes the room out of a recording, or turns it up. The Music engine estimates the late reverb in each frequency and removes it smoothly, leaving held notes and attacks alone. The Voice engine also removes early reflections and works best on speech and solo voice.',
    'LEARN measures the room\'s decay from your recording. Reverb, Strength, Damping, Early and Room set how much goes, and Split with its mute and solo buttons lets you hear the direct sound and the removed reverb separately.'
  ],
  'FXD Denoise': [
    'Takes noise out of recordings: hiss, hum, fans, rooms, traffic, wind and crowds. The Neural engine is a real-time network trained on speech and fine-tuned on singing; it needs no noise profile and handles noise that changes.',
    'The Spectral engine is for music and anything that is not voice: it tracks the noise as it plays, or learns it from a noise-only part and holds it. Reduction, Strength and the frequency limits set how much goes, and Split lets you hear the noise that was taken out.'
  ],
  'FXD Surface Noise': [
    'The noises of old media, built in layers: a record\'s surface, crackle, pops, scratches and rumble, plus mains hum, radio static and tape hiss. Each layer has its own level and character controls and an on switch.',
    'Record type, RPM and Age set the overall feel. Follow makes the noise follow the music\'s level, Gate keeps silence silent, and Noise Only lets you print the noise on its own track.'
  ],
  'FXD Utility': [
    'The everyday mixing tool: gain, balance, stereo width, separate mid and side levels, channel routing (stereo, left only, right only, swap, mono), polarity flip per side, bass mono and a DC filter.',
    'Live meters show peak level, correlation and width, with a goniometer. Every gain moves smoothly, so you can automate or modulate any of them without clicks.'
  ],
  'FXD Widener': [
    'Makes width from velvet noise instead of a short delay. The result sounds like space rather than the comb-filter colour of a Haas widener, and the mono sum stays exactly the same as the input, so nothing disappears in mono.',
    'Length, Density and Decay change the character, and Variation picks different patterns. Bass Mono keeps the lows centred, and Transient Guard keeps attacks focused. A goniometer and a correlation meter show the result.'
  ],
  'FXD Vocoder': [
    'Your voice shapes a carrier. The carrier can be the built-in synth (played by MIDI, or following the pitch you sing, with scales and chords), any track sent to the sidechain, or the voice itself for formant shifting.',
    'Classic is the analog channel-vocoder sound with 4 to 64 bands. Talkbox gives the clearest words. Formant, Unvoiced and Sibilance keep it intelligible, and Freeze holds a vowel. The synth has waves, unison, detune, glide and octave.'
  ],
  'Prism EQ+': [
    'Everything in Prism EQ, plus creative tools. Bands get creative filter shapes, analog models per band, drawn dynamics curves, adaptive types that react to transients or unmask other tracks, and fractional slopes.',
    'Every band can have its own LFO, and Morph trails let a band travel along a path you draw. It uses the same FXD Effects licence.'
  ]
};
