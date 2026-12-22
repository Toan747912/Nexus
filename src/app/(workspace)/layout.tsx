import { AppNavigation } from "@/core/components/app-navigation";

export default function WorkspaceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <AppNavigation />
      <main
        id="main-content"
        className="min-w-0 px-5 pb-28 pt-8 sm:px-8 md:px-10 md:pb-10 md:pt-10"
      >
        {children}
      </main>
    </div>
  );
}