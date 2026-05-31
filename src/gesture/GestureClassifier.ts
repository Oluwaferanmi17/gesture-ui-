import type { HandLandmark, GestureType } from './gestureTypes';

const THUMB_TIP  = 4;
const INDEX_TIP  = 8;
const MIDDLE_TIP = 12;
const RING_TIP   = 16;
const PINKY_TIP  = 20;
const INDEX_MCP  = 5;
const MIDDLE_MCP = 9;
const RING_MCP   = 13;
const PINKY_MCP  = 17;

function distance(a: HandLandmark, b: HandLandmark): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

function isFingerExtended(tip: HandLandmark, mcp: HandLandmark): boolean {
  return tip.y < mcp.y - 0.04;
}

export function classifyGesture(landmarks: HandLandmark[]): GestureType {
  if (landmarks.length < 21) return 'none';

  const thumbTip  = landmarks[THUMB_TIP];
  const indexTip  = landmarks[INDEX_TIP];
  const middleTip = landmarks[MIDDLE_TIP];
  const ringTip   = landmarks[RING_TIP];
  const pinkyTip  = landmarks[PINKY_TIP];
  const indexMCP  = landmarks[INDEX_MCP];
  const middleMCP = landmarks[MIDDLE_MCP];
  const ringMCP   = landmarks[RING_MCP];
  const pinkyMCP  = landmarks[PINKY_MCP];

  const pinchDist = distance(thumbTip, indexTip);
  if (pinchDist < 0.05) return 'pinch';

  const indexUp  = isFingerExtended(indexTip, indexMCP);
  const middleUp = isFingerExtended(middleTip, middleMCP);
  const ringUp   = isFingerExtended(ringTip, ringMCP);
  const pinkyUp  = isFingerExtended(pinkyTip, pinkyMCP);

  if (indexUp && middleUp && ringUp && pinkyUp) return 'open_palm';
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return 'point';
  if (!indexUp && !middleUp && !ringUp && !pinkyUp) return 'fist';

  return 'none';
}

export function getPinchDistance(landmarks: HandLandmark[]): number {
  if (landmarks.length < 21) return 1;
  return distance(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);
}

export function detectSwipe(
  velocity: { x: number; y: number },
  currentGesture: GestureType
): GestureType {
  const SWIPE_THRESHOLD = 0.025;
  if (Math.abs(velocity.x) > SWIPE_THRESHOLD) {
    return velocity.x > 0 ? 'swipe_right' : 'swipe_left';
  }
  return currentGesture;
}
