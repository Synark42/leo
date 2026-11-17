"use client";
import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
export default function AccessibleDialog({
  title,
  onClose,
  children,
  overlayClass,
  className,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  overlayClass: string;
  className: string;
}) {
  const opener = useRef<HTMLElement | null>(
    typeof document === "undefined"
      ? null
      : (document.activeElement as HTMLElement | null),
  );
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClass} />
        <Dialog.Content
          className={className}
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (opener.current?.isConnected) opener.current.focus();
          }}
        >
          <Dialog.Title className="dialog-visually-hidden">
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
