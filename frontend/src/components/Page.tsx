import type { ReactNode } from 'react'

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <title>{`${title} | Accountable`}</title>
      <header className="mb-5 flex min-h-12 items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">{title}</h1>
      </header>
      {children}
    </>
  )
}
