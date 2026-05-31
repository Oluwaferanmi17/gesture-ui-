export type GestureType =
  | 'pinch'
  | 'swipe_left'
  | 'swipe_right'
  | 'open_palm'
  | 'point'
  | 'fist'
  | 'none';

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureEvent {
  type: GestureType;
  position: { x: number; y: number };
  confidence: number;
  timestamp: number;
}

export interface HandState {
  landmarks: HandLandmark[];
  gesture: GestureType;
  position: { x: number; y: number };
  pinchDistance: number;
  velocity: { x: number; y: number };
}
