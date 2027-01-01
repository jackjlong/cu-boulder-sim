import { rideChoices } from "../rides/choices.ts";

// Every key of the game, for the Controls sheet. hints.test.ts compares it with the code that listens for them.

export type Control = { does: string; keys: string[]; codes: string[] };
const row = (does: string, keys: string | string[], ...codes: string[]): Control => ({ does, keys: [keys].flat(), codes });

export const controlsFor = (rooms: boolean): readonly { title: string; rows: Control[] }[] => [
  {
    title: "Choose a ride",
    rows: [
      row("Open or close the ride picker", "Z", "KeyZ"),
      ...rideChoices.map(([, name], i) => row(name, ["Z", "then", String(i + 1)], "KeyZ", "Digit" + (i + 1))),
    ],
  },
  {
    title: "On foot",
    rows: [
      row("Walk", ["W", "A", "S", "D", "or arrows"], "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"),
      row("Run", "Shift", "ShiftLeft", "ShiftRight"),
      row("Look", ["Drag", "or", "I", "J", "K", "L"], "KeyI", "KeyJ", "KeyK", "KeyL"),
      row("Jump", "Space", "Space"),
      row("Wave", "Q", "KeyQ"),
      row("Cheer", "Y", "KeyY"),
      row("Basketball on or off", "O", "KeyO"),
      row("Hold and release to shoot", "Space", "Space"),
      row("Join or leave the Quad social", "U", "KeyU"),
      row(rooms ? "Dance, at the social or with other players" : "Dance at the social", ["1", "2", "3"], "Digit1", "Digit2", "Digit3"),
      row(rooms ? "Dap up, at the social or beside another player" : "Dap up at the social", "F", "KeyF"),
      row("Dance off at the social", "N", "KeyN"),
      ...(rooms ? [row("Type to other players, or say a phrase", ["Enter", "then", "1", "to", "8"], "Enter", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8")] : []),
      row("Camera distance", ["Wheel", "or", "V"], "KeyV"),
      row("Doors", "open by themselves"),
    ],
  },
  {
    title: "Everywhere",
    rows: [
      row("Controls", "?", "?"),
      row("Campus map", "M", "KeyM"),
      row("Photo mode", "P", "KeyP"),
      row("Take a photo in photo mode", "Enter", "Enter"),
      row("Hide or show the small map and names", "H", "KeyH"),
      row("Back to Norlin Quad", "R", "KeyR"),
      row("Menu", "Esc", "Escape"),
      row("Keys on other keyboards", "in the same places as on a US one"),
    ],
  },
  {
    title: "Driving the BMW M3",
    rows: [
      row("Accelerate", "W", "KeyW"),
      row("Steer", ["A", "D"], "KeyA", "KeyD"),
      row("Brake, then reverse", "S", "KeyS"),
      row("Drive faster", "Shift", "ShiftLeft", "ShiftRight"),
      row("Tap while turning to drift, keep accelerating to slide on", "Space", "Space"),
      row("Restart on Colorado Avenue", "1", "Digit1"),
      row("Park or get back in", "E", "KeyE"),
    ],
  },
  {
    title: "While riding",
    rows: [
      row("Step off", "Z", "KeyZ"),
      row("Bike: sprint", "Shift", "ShiftLeft", "ShiftRight"),
      row("Bike: hop", "Space", "Space"),
      row("Jetpack: climb", ["Hold", "Space"], "Space"),
      row("Jetpack: come down", "C", "KeyC"),
      row("Jetpack: burst of speed", "Shift", "ShiftLeft", "ShiftRight"),
      row("Skateboard on or off", "X", "KeyX"),
      row("Kickflip", "Space", "Space"),
      row("Ollie, heelflip, shove-it, 360 flip", ["1", "2", "3", "4"], "Digit1", "Digit2", "Digit3", "Digit4"),
      row("Clean catch", "Any trick key again before landing"),
      row("Manual, lean forward and back to balance", ["Hold", "C"], "KeyC"),
      row("Hoverboard on or off", "B", "KeyB"),
      row("Hop, or hold to climb", "Space", "Space"),
      row("Come down", "C", "KeyC"),
      row("Scooter on or off", "T", "KeyT"),
      row("Ride a parked scooter, or step off", "E", "KeyE"),
      row("Bus: get on or off", "E", "KeyE"),
      row("Bus: sit or stand", "F", "KeyF"),
      row("Bus: look from outside", "V", "KeyV"),
    ],
  },
  {
    title: "Game day at Folsom",
    rows: [
      row("Start or end, at a gate", "G", "KeyG"),
      row("Go down to the field", "F", "KeyF"),
      row("Kick, beside the ball", "E", "KeyE"),
      row("Aim", ["Mouse", "or", "A", "D"], "KeyA", "KeyD", "ArrowLeft", "ArrowRight"),
      row("Power, let go to kick", "Space", "Space"),
      row("Leave the contest", "Esc", "Escape"),
    ],
  },
];
