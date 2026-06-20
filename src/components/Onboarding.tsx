"use client";

import { DEFAULT_PROFILE, type Profile } from "@/lib/targets";
import ProfileForm from "./ProfileForm";
import Footer from "./Footer";
import Wordmark from "./Wordmark";

export default function Onboarding({ onComplete }: { onComplete: (p: Profile) => Promise<void> }) {
  return (
    <div className="mx-auto min-h-screen max-w-md px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <Wordmark className="text-4xl" />
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted">
          Let&apos;s set your daily calorie and macro goals. Answer a few questions and
          we&apos;ll do the math.
        </p>
      </div>
      <ProfileForm initial={DEFAULT_PROFILE} submitLabel="Start tracking" onSubmit={onComplete} />
      <Footer />
    </div>
  );
}
