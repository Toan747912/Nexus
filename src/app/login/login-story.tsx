const milestones = [
  { number: "01", label: "Chọn điều quan trọng" },
  { number: "02", label: "Học thêm mỗi ngày" },
  { number: "03", label: "Tiến bộ theo cách của bạn" },
] as const;

export function LoginStory() {
  return (
    <section className="relative isolate flex min-w-0 flex-col overflow-hidden bg-[#172665] px-6 pb-6 pt-7 text-white sm:px-10 lg:min-h-dvh lg:justify-between lg:px-12 lg:py-11 xl:px-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_10%,#7b61ff99,transparent_40%),radial-gradient(circle_at_88%_82%,#16d4d999,transparent_36%),linear-gradient(150deg,#172665,#19215a_58%,#121a48)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/4 -z-10 size-[24rem] rounded-full border border-white/10 sm:size-[32rem]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 top-1/3 -z-10 size-[16rem] rounded-full border border-white/10 sm:size-[23rem]" />

      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-lg shadow-indigo-950/20 backdrop-blur">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-cyan-200">
            <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
            <path d="m19 17 .6 1.4L21 19l-1.4.6L19 21l-.6-1.4L17 19l1.4-.6L19 17Z" />
          </svg>
        </span>
        <div>
          <p className="text-xl font-semibold tracking-tight">Nexus</p>
          <p className="text-xs text-indigo-100/80">Không gian phát triển của bạn</p>
        </div>
      </div>

      <div className="auth-enter mt-9 max-w-xl lg:my-auto">
        <p className="hidden text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200 lg:block">
          Mỗi ngày, một bước tiến
        </p>
        <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:mt-5 lg:text-5xl lg:leading-[1.15] xl:text-6xl">
          Học sâu hơn.
          <span className="block text-cyan-200">Đi xa hơn.</span>
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-indigo-100/85 sm:text-base lg:mt-6 lg:text-lg">
          Mỗi mục tiêu lớn bắt đầu từ một bước nhỏ. Hôm nay là một ngày tốt để tiếp tục hành trình của bạn.
        </p>
      </div>

      <div className="auth-enter-delayed mt-10 hidden grid-cols-3 gap-3 lg:grid">
        {milestones.map(({ number, label }) => (
          <div key={number} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <span aria-hidden="true" className="mb-5 flex size-7 items-center justify-center rounded-lg bg-cyan-200/15 text-xs font-semibold text-cyan-200">{number}</span>
            <p className="mt-1 text-sm font-medium leading-snug">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
