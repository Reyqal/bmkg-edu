import { Suspense } from "react";
import JoinQuizView from "@/components/quiz/JoinQuizView";

export default function KuisPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bmkg-pastel-sky-bg flex items-center justify-center font-display text-lg">
          Memuat Kuis BMKG Edu...
        </div>
      }
    >
      <JoinQuizView showUserNavbar={true} />
    </Suspense>
  );
}
