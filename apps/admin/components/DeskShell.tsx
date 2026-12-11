"use client";

import { Sidebar } from "./Sidebar";

export function DeskShell({
  name,
  demo,
  children,
}: {
  name: string;
  demo: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-ivory">
      <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col min-[960px]:grid min-[960px]:grid-cols-[256px_1fr]">
        <Sidebar name={name} demo={demo} />
        <main className="min-w-0 px-4 py-6 sm:px-10 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
