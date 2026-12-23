import { type ReactNode, useRef } from "react";

type Props = {
  button: string;
  title: string;
  /** Runs first; the dialog stays closed if it returns false. */
  beforeOpen?: () => Promise<unknown>;
  children: ReactNode;
};

/** A button that opens a dialog. Done, Escape or a click outside closes it. */
export function Dialog({ button, title, beforeOpen, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  async function open() {
    if (!beforeOpen || (await beforeOpen())) dialog.current?.showModal();
  }
  return (
    <>
      <button onClick={open}>{button}</button>
      <dialog ref={dialog} aria-label={title} closedby="any">
        <h2>{title}</h2>
        {children}
        <form method="dialog">
          <button>Done</button>
        </form>
      </dialog>
    </>
  );
}
