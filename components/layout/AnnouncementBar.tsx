import { SITE_CONTENT } from "@/lib/content";

export function AnnouncementBar() {
  return (
    <div className="border-b border-border bg-sage-soft text-charcoal">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-2 text-center text-xs font-medium tracking-wide sm:px-6 lg:px-8">
        <p>{SITE_CONTENT.announcement}</p>
      </div>
    </div>
  );
}
