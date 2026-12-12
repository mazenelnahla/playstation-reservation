import { LoaderCircle } from "lucide-react";
import { AppLogo, appConfig } from "../config/appConfig";

export default function StartupSplash({ isArabic }: { isArabic: boolean }) {
  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="grid min-h-dvh place-items-center bg-[var(--shell-workspace)] text-[var(--shell-text)]"
    >
      <div className="flex flex-col items-center gap-6">
        <AppLogo
          className={appConfig.logoUrl
            ? "h-32 w-48 object-contain"
            : "grid size-24 place-items-center rounded-3xl bg-indigo-600 shadow-lg shadow-indigo-500/20"}
          iconClassName="size-14 text-white"
        />
        <div role="status" className="flex items-center gap-2 text-sm font-medium">
          <LoaderCircle aria-hidden="true" className="size-4 text-indigo-400 light:text-indigo-600 motion-safe:animate-spin" />
          {isArabic ? "جارٍ التحميل…" : "Loading…"}
        </div>
      </div>
    </main>
  );
}
