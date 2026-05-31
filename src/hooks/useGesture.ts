import { useEffect, useRef } from 'react';
import { GestureEngine } from '../gesture/GestureEngine';
import { useGestureStore } from '../store/gestureStore';
import { SoundFeedback } from '../sound/SoundFeedback';

export function useGesture() {
  const videoRef      = useRef<HTMLVideoElement>(null);
  const engineRef     = useRef<GestureEngine | null>(null);
  const soundRef      = useRef<SoundFeedback | null>(null);
  const prevGesture   = useRef('none');
  const updateHandState = useGestureStore(s => s.updateHandState);

  useEffect(() => {
    if (!videoRef.current) return;
    soundRef.current  = new SoundFeedback();

    engineRef.current = new GestureEngine(videoRef.current, (state) => {
      updateHandState(state);

      if (state.gesture !== prevGesture.current) {
        prevGesture.current = state.gesture;
        const snd = soundRef.current!;
        if (state.gesture === 'pinch')                               snd.pinch();
        else if (state.gesture === 'open_palm')                      snd.menuOpen();
        else if (state.gesture === 'swipe_left' || state.gesture === 'swipe_right') snd.swipe();
        else if (state.gesture === 'point')                          snd.hover();
      }
    });

    engineRef.current.start().catch(console.error);
    return () => engineRef.current?.stop();
  }, [updateHandState]);

  return videoRef;
}
