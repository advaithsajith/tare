# Tare

The last part of the Hanging Weight series and the end of the decline timeline. Fifteen years on, Greta goes into the plant for her brother. Ros guides her by radio from the car.

Play in the browser: https://advaithsajith.github.io/tare/

## Controls
WASD move, mouse look, Shift run, E use, F torch, Esc pause.

## What happens
1. Learn the rules: Wes's time cards, his recordings, and his body in the breaker room.
2. Fetch render oil and the specimen jar.
3. Starve it: burn the meat in three places. Each fire shrinks the creature, and it comes out of the flames after you, faster each time.
4. It goes back to the hopper, small. Hans is in there, kept, and he asks you to end it.
5. Kill it (open the jar, seal the lid in time, fill it with oil, furnace, then read the scale), or take his hand.

## Endings (saved as `hw.tare.ending`)
- **Tare**: the jar, the oil, the fire. 0.0 kg. The true ending.
- **Net**: you let Hans live. It is not over.
- **The worst timeline** (second button on the title; marked "yours" if Dead Weight was ended by clocking in on the same site): Ros is the host. **Containment** if she catches you, **Ground Zero** if you get out.

## Development
- Blender assets: `tools/make_jar.py` then `tools/crunch_jar.py`. Hans and the Shrink come from Live Weight.
- Test hooks: `HW.dbg.begin(worst)`, `go(0-5)`, `tp`, `meet()`, `choose(bool)`, `state()`, `HW.step(seconds)`; `tools/playbot.js` plays it with input events only (`PB.auto`).

## Windows download
`Tare-win64.exe` on the [releases page](https://github.com/advaithsajith/tare/releases) runs the same game in its own window. It needs Microsoft Edge or Chrome, installs nothing, and is not code-signed, so Windows SmartScreen will ask before the first run.
