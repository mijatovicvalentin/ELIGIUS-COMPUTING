"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Video, Square } from "lucide-react";
import { useApp } from "./shell";

export function Recorder({
  canvas,
  startPlayback,
}: {
  canvas: RefObject<HTMLCanvasElement | null>;
  startPlayback: () => void;
}) {
  const media = useRef<MediaRecorder | null>(null);
  const [recording, set] = useState(false);
  const [canStop, ready] = useState(false);
  const { toast } = useApp();
  useEffect(
    () => () => {
      const r = media.current;
      if (r && r.state !== "inactive") r.stop();
    },
    [],
  );
  function toggle() {
    if (!canvas.current) return;
    const active = media.current;
    if (active && active.state !== "inactive") {
      active.stop();
      return;
    }
    if (!canvas.current.captureStream || typeof MediaRecorder === "undefined") {
      toast("This browser does not support canvas recording.");
      return;
    }
    const mime = ["video/webm;codecs=vp8", "video/webm", "video/mp4"].find((v) =>
      MediaRecorder.isTypeSupported(v),
    );
    if (!mime) {
      toast("No supported video encoder was found.");
      return;
    }
    const stream = canvas.current.captureStream(24);
    const close = () => stream.getTracks().forEach((track) => track.stop());
    try {
      const recorder = (media.current = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 4_000_000,
      }));
      const chunks: Blob[] = [];
      let encoded = false;
      const startup = setTimeout(() => {
        if (!encoded && recorder.state === "recording") recorder.stop();
      }, 20000);
      const timer = setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 60000);
      recorder.ondataavailable = (event) => {
        if (event.data.size) {
          chunks.push(event.data);
          if (!encoded && event.data.size > 128) {
            encoded = true;
            ready(true);
            if (recorder.state === "recording") startPlayback();
          }
        }
      };
      recorder.onstop = () => {
        clearTimeout(timer);
        clearTimeout(startup);
        set(false);
        close();
        if (!encoded) {
          toast("No frames captured. Try again with the page in focus.");
          return;
        }
        const url = URL.createObjectURL(new Blob(chunks, { type: mime })),
          anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "eligius-surface." + (mime.includes("webm") ? "webm" : "mp4");
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      };
      ready(false);
      recorder.start(250);
      const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
      track.requestFrame?.();
      const request = setInterval(() => {
        if (recorder.state === "inactive") {
          clearInterval(request);
          return;
        }
        track.requestFrame?.();
        if (!encoded && canvas.current) {
          const ctx = canvas.current.getContext("2d");
          if (ctx) ctx.fillRect(0, 0, 1, 1);
        }
      }, 125);
      set(true);
    } catch {
      close();
      toast("Video recording is unavailable in this browser.");
    }
  }
  return (
    <button
      className={"record " + (recording ? "danger" : "")}
      aria-label={recording ? "Stop & save" : "Record"}
      disabled={recording && !canStop}
      onClick={toggle}
      title="Save a video of the canvas, up to 60 seconds"
    >
      {recording ? (
        <>
          <Square size={13} fill="currentColor" />
          {canStop ? "Stop & save" : "Preparing…"}
        </>
      ) : (
        <>
          <Video size={15} />
          Record
        </>
      )}
    </button>
  );
}
