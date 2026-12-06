export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <p className="mb-6 text-sm font-medium text-muted-foreground">Admin</p>
      {children}
    </div>
  );
}
