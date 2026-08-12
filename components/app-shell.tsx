import PrimaryNav from "@/components/primary-nav";

export default function AppShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* `relative` anchors the mobile drawer, which is positioned against the header. */}
      <header className="relative border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-3">
          <span className="min-w-0 truncate text-base font-semibold">Shell</span>
          <PrimaryNav />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
