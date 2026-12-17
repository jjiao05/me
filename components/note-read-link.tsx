import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

type Props = {
  slug: string;
  className?: string;
};

// 展开阅读: from a note's summary to its page.
export function NoteReadLink({ slug, className }: Props) {
  const t = useTranslations("notes");
  return (
    <Link
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#8DEEE9] px-[22px] text-base font-semibold text-[#0B302C] hover:bg-[#B2F9EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8DEEE9]",
        className
      )}
      href={`/notes/${slug}`}
    >
      {t("readMore")}
      <ArrowRight aria-hidden className="size-4" strokeWidth={1.8} />
    </Link>
  );
}
