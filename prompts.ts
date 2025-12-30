
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export const promptSuggestions = [
  { emoji: '🤖', prompt: 'A tiny robot doing a happy dance in the center.' },
  { emoji: '💫', prompt: 'Spin the entire scene in a cinematic 360-degree rotation.' },
  { emoji: '🎨', prompt: 'Transform it into a living oil painting with swirling brushstrokes.' },
  { emoji: '🌸', prompt: 'Make cherry blossoms gently fall and drift across the view.' },
  { emoji: '👾', prompt: 'Animate it like a retro 8-bit game character idle animation.' },
  { emoji: '🎈', prompt: 'Make the subject float upwards like a balloon.' },
  { emoji: '🌊', prompt: 'Add a dreamy underwater wave effect to everything.' },
];

export const loadingPhrases = [
  "Studying your scene...",
  "Sketching keyframes...",
  "Applying creative magic...",
  "Inking the animation...",
  "Smoothing the loop...",
  "Finalizing the frames...",
  "Almost ready to move!"
];

export const buildCreativeInstruction = (
  storyPrompt: string, 
  originalImage: string | null, 
  frameCount: number
): string => {
  const baseInstruction = `Create a high-quality, ${frameCount}-frame animated loop. The movement must be fluid and perfectly cyclical (the last frame must connect seamlessly back to the first).`;
  const consistencyInstruction = `CRITICAL: Maintain strict visual consistency. The subject's shape, colors, and identity must be identical across all frames. Only the motion should change. Use "onion-skinning" logic to ensure smooth transitions between adjacent frames.`;
  const gridInstruction = `The output MUST be a 3x3 grid of frames. Frame 1 is top-left, Frame 2 is top-middle, Frame 3 is top-right, and so on.`;

  const frameDurationInstruction = `
Evaluate the complexity of the requested motion to determine the 'frameDuration':
- Dynamic/Fast (dancing, spinning): 80-110ms
- Moderate (walking, waving): 120-180ms
- Cinematic/Slow (floating, slow-growth): 200-500ms
`;

  let direction = '';
  if (originalImage) {
    direction = `
CREATIVE TASK: 
Animate the subject from the provided reference image.
Subject: ${storyPrompt || "Keep the subject as is but add subtle life."}
${baseInstruction}
${consistencyInstruction}
${gridInstruction}`;
  } else {
    direction = `
CREATIVE TASK:
Generate a brand new animation from scratch.
Subject: ${storyPrompt}
${baseInstruction}
${gridInstruction}`;
  }

  return `
${direction}
${frameDurationInstruction}

REQUIRED RESPONSE FORMAT:
1. JSON segment: {"frameDuration": <number_in_ms>}
2. The ${frameCount}-frame sprite sheet image (1024x1024, 3x3 grid).
`;
};
