import type { Language } from "../context/LanguageContext";
import Button from "./ui/Button";

export default function LanguageSelection({ onSelect }: { onSelect: (language: Language) => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--shell-workspace)] p-4 text-[var(--shell-text)]">
      <section aria-labelledby="language-heading" className="w-full max-w-md rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-6 text-center sm:p-8">
        <h1 id="language-heading" className="text-2xl font-semibold">
          <span lang="en" className="block">Choose your language</span>
          <span lang="ar" dir="rtl" className="mt-2 block">اختر لغة التطبيق</span>
        </h1>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" size="lg" lang="en" onClick={() => onSelect("en")}>English</Button>
          <Button type="button" variant="outline" size="lg" lang="ar" dir="rtl" onClick={() => onSelect("ar")}>العربية</Button>
        </div>
      </section>
    </main>
  );
}
