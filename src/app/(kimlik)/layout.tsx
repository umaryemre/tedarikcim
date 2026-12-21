export default function KimlikDuzeni({ children }: LayoutProps<"/">) {
  return <div className="mx-auto flex w-full max-w-md flex-col gap-6">{children}</div>;
}
