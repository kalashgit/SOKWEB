import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

type SoundGraph = {
  context: AudioContext;
  master: GainNode;
  nodes: AudioNode[];
};

function createAmbientGraph(): SoundGraph {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const bufferLength = context.sampleRate * 3;
  const noiseBuffer = context.createBuffer(1, bufferLength, context.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < bufferLength; i += 1) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    channel[i] = brown * 3.5;
  }

  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const lowPass = context.createBiquadFilter();
  lowPass.type = "lowpass";
  lowPass.frequency.value = 360;
  lowPass.Q.value = 0.45;
  const noiseGain = context.createGain();
  noiseGain.gain.value = 0.18;
  noise.connect(lowPass);
  lowPass.connect(noiseGain);
  noiseGain.connect(master);
  noise.start();

  const oscillators: OscillatorNode[] = [];
  for (const [frequency, volume] of [[110, 0.012], [164.81, 0.006]] as const) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillators.push(oscillator);
  }

  return { context, master, nodes: [noise, lowPass, noiseGain, ...oscillators] };
}

export function SoundToggle() {
  const [enabled, setEnabled] = useState(false);
  const graph = useRef<SoundGraph | null>(null);
  const timer = useRef<number | null>(null);

  const toggle = useCallback(async () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }

    if (!graph.current) {
      try {
        graph.current = createAmbientGraph();
      } catch {
        setEnabled(false);
        return;
      }
    }

    const current = graph.current;
    try {
      if (current.context.state === "closed") {
        graph.current = createAmbientGraph();
      }
      const active = graph.current;
      if (!enabled) {
        await active.context.resume();
        active.master.gain.cancelScheduledValues(active.context.currentTime);
        active.master.gain.setTargetAtTime(0.42, active.context.currentTime, 0.85);
        setEnabled(true);
      } else {
        active.master.gain.cancelScheduledValues(active.context.currentTime);
        active.master.gain.setTargetAtTime(0, active.context.currentTime, 0.35);
        setEnabled(false);
        timer.current = window.setTimeout(() => {
          if (graph.current?.context.state === "running" && graph.current.master.gain.value < 0.015) {
            void graph.current.context.suspend();
          }
        }, 1400);
      }
    } catch {
      setEnabled(false);
    }
  }, [enabled]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    const current = graph.current;
    if (!current) return;
    current.master.gain.cancelScheduledValues(current.context.currentTime);
    current.master.gain.setTargetAtTime(0, current.context.currentTime, 0.08);
    window.setTimeout(() => {
      current.nodes.forEach((node) => {
        try {
          if ("stop" in node && typeof node.stop === "function") node.stop();
          node.disconnect();
        } catch {
          // Nodes may already be stopped or disconnected during browser teardown.
        }
      });
      void current.context.close();
    }, 350);
  }, []);

  return (
    <button
      type="button"
      className="sound-toggle"
      onClick={() => void toggle()}
      aria-label={enabled ? "Turn ambient sound off" : "Turn ambient sound on"}
      aria-pressed={enabled}
      title={enabled ? "Sound on" : "Sound off"}
    >
      {enabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      <span>Sound {enabled ? "on" : "off"}</span>
    </button>
  );
}
