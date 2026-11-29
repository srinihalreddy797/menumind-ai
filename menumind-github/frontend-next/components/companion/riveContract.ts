/**
 * The contract between the chat and the companion `.riv` file. When you build the animation in
 * the Rive editor, use exactly these names (they're case-sensitive):
 *
 * - State machine:  "Companion"
 * - Boolean input:  "hover"      true while the pointer is over the companion
 * - Boolean input:  "listening"  true while the chat's voice mode is listening
 * - Trigger input:  "respond"    fired once each time MenuMind's answer arrives
 *
 * Inputs that don't exist in the file are simply skipped, so a partial animation still works.
 */
export const COMPANION_SRC = "/stormbreaker.riv";
export const STATE_MACHINE = "Companion";
export const INPUT_HOVER = "hover";
export const INPUT_LISTENING = "listening";
export const INPUT_RESPOND = "respond";
