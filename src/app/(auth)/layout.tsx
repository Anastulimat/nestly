export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="from-primary/10 via-background to-background flex flex-1 flex-col items-center justify-center bg-gradient-to-br p-4">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Nestly</h1>
        <p className="text-muted-foreground text-sm">
          Les finances de la famille, en toute sérénité.
        </p>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}
