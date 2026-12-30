import { X } from 'lucide-react'
import { Dialog as RadixDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { IconButton } from './Button'

type Props = {
  title: string
  description?: ReactNode
  onClose: () => void
  wide?: boolean
  children: ReactNode
}

/** Open for as long as it is on the page. Escape and a click outside close it. */
export function Dialog({ title, description, onClose, wide, children }: Props) {
  return (
    <RadixDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-10 grid justify-items-center overflow-y-auto bg-midnight/55 px-4 py-14">
          <RadixDialog.Content
            {...(description ? {} : { 'aria-describedby': undefined })}
            className={`h-fit w-full rounded-[20px] bg-panel p-7 shadow-dialog focus-visible:outline-none ${wide ? 'max-w-[860px]' : 'max-w-[520px]'}`}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <RadixDialog.Title className="text-xl font-semibold wrap-anywhere">
                  {title}
                </RadixDialog.Title>
                {description && (
                  <RadixDialog.Description className="mt-1 text-muted">
                    {description}
                  </RadixDialog.Description>
                )}
              </div>
              <RadixDialog.Close asChild>
                <IconButton icon={X} label="Close" className="-mt-1 -mr-2" />
              </RadixDialog.Close>
            </div>
            {children}
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}
