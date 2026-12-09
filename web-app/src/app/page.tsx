"use client";

import { Suspense } from "react";
import JoinQuizView from "@/components/quiz/JoinQuizView";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bmkg-pastel-sky-bg flex items-center justify-center font-display text-lg">
          Memuat BMKG Edu Web...
        </div>
      }
    >
      <JoinQuizView showUserNavbar={false} />
    </Suspense>
  );
}
