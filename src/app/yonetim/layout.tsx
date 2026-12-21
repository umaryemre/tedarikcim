import { Suspense } from "react";
import { YonetimMenusu } from "@/components/yonetim/yonetim-menusu";
import { Skeleton } from "@/components/ui/skeleton";

/** Yalnızca menüyü ekler. Yetkiyi her sayfa kendisi denetler. */
export default function YonetimDuzeni({ children }: LayoutProps<"/yonetim">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<Skeleton aria-hidden className="h-12 w-full" />}>
        <YonetimMenusu />
      </Suspense>
      {children}
    </div>
  );
}
