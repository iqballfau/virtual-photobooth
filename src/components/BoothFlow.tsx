"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { draftStore } from "@/lib/draftStore";
import { DEFAULT_FRAME_ID } from "@/lib/frameConfig";
import { markUploadDone, cooldownRemainingSeconds } from "@/lib/uploadClient";
import { applyThemePreset, resolveThemePreset } from "@/lib/themePresets";
import { BotanicalBackdrop } from "./ui/WeddingOrnaments";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { GalleryView } from "./gallery/GalleryView";
import { Step1Splash } from "./steps/Step1Splash";
import { Step2Cover } from "./steps/Step2Cover";
import { Step3Name } from "./steps/Step3Name";
import { Step4Frame } from "./steps/Step4Frame";
import { Step5Camera } from "./steps/Step5Camera";
import { Step6Audio } from "./steps/Step6Audio";
import { Step7Review } from "./steps/Step7Review";
import { Step8Success } from "./steps/Step8Success";

type ViewState = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | "gallery";

export function BoothFlow({ event: rawEvent }: { event: EventRecord }) {
  // Preset tema (jika ada) menimpa warna event.theme; acara tanpa preset memakai objek asli.
  const themePreset = resolveThemePreset(rawEvent);
  const event = useMemo(() => applyThemePreset(rawEvent, themePreset), [rawEvent, themePreset]);
  const [view, setView] = useState<ViewState>(1);
  const [lastMemory, setLastMemory] = useState<MemoryRecord | null>(null);
  const [lastMerged, setLastMerged] = useState<Blob | null>(null);

  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.get, draftStore.get);

  useEffect(() => {
    draftStore.init(event.slug);
  }, [event.slug]);

  const goToStep3 = () => {
    const remaining = cooldownRemainingSeconds();
    if (remaining > 0) {
      alert(`Mohon tunggu ${Math.ceil(remaining / 60)} menit lagi sebelum mengirim kenangan baru.`);
      return;
    }
    setView(3);
  };

  const renderCurrentStep = () => {
    if (view === 1) {
      return <Step1Splash event={event} onOpen={() => setView(2)} />;
    }

    if (view === 2) {
      return (
        <Step2Cover
          event={event}
          onStart={goToStep3}
          onOpenGallery={() => setView("gallery")}
        />
      );
    }

    if (view === 3) {
      return (
        <Step3Name
          event={event}
          initialName={draft.guestName}
          onBack={() => setView(2)}
          onNext={(guestName) => {
            draftStore.update({ guestName });
            setView(4);
          }}
        />
      );
    }

    if (view === 4) {
      return (
        <Step4Frame
          event={event}
          initialFrameId={draft.frameId || DEFAULT_FRAME_ID}
          onBack={() => setView(3)}
          onNext={(frameId) => {
            draftStore.update({ frameId, photos: [], merged: null });
            setView(5);
          }}
        />
      );
    }

    if (view === 5) {
      return (
        <Step5Camera
          event={event}
          frameId={draft.frameId || DEFAULT_FRAME_ID}
          initialPhotos={draft.photos}
          onBack={() => setView(4)}
          onNext={(photos) => {
            draftStore.update({ photos, merged: null });
            setView(6);
          }}
        />
      );
    }

    if (view === 6) {
      return (
        <Step6Audio
          event={event}
          initialAudio={draft.audio}
          onBack={() => setView(5)}
          onNext={(audio) => {
            draftStore.update({ audio });
            setView(7);
          }}
        />
      );
    }

    if (view === 7) {
      return (
        <Step7Review
          event={event}
          draft={draft}
          onMergedReady={(merged) => draftStore.update({ merged })}
          onBack={() => setView(6)}
          onSuccess={(memory, mergedBlob) => {
            markUploadDone();
            setLastMemory(memory);
            setLastMerged(mergedBlob);
            draftStore.reset();
            setView(8);
          }}
        />
      );
    }

    if (view === 8 && lastMemory) {
      return (
        <Step8Success
          event={event}
          memory={lastMemory}
          mergedBlob={lastMerged}
          onOpenGallery={() => setView("gallery")}
          onBackHome={() => setView(2)}
        />
      );
    }

    return (
      <GalleryView
        event={event}
        onBack={() => setView(2)}
        onAddMoment={goToStep3}
      />
    );
  };

  const stepView = (
    <div key={view} className="w-full min-h-dvh animate-step-in">
      {renderCurrentStep()}
    </div>
  );

  // Tanpa preset: JSX identik dengan sebelumnya (tidak ada wrapper tambahan).
  if (!themePreset) return stepView;

  // Wrapper scope tema berada DI LUAR elemen beranimasi (transform) agar lapisan
  // `position: fixed` (latar ornamen) tetap relatif ke viewport.
  return (
    <div data-theme={themePreset}>
      <BotanicalBackdrop />
      {stepView}
    </div>
  );
}
