export default function KimlikDuzeni({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 rounded-xl border bg-card p-5 sm:p-8">
      {children}
    </div>
  );
}
