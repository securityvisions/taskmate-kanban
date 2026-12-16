import {
  useCallback,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import { Tooltip } from "@base-ui/react/tooltip";
import { Check, ChevronDown, X } from "lucide-react";

export function IconButton({
  label,
  className = "",
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={450}
        render={<button type="button" aria-label={label} className={"icon-button " + className} {...props} />}
      />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6} className="float-layer">
          <Tooltip.Popup className="hint">{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

interface ModalProps {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  className?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  hideTitle?: boolean;
}

export function Modal({ title, onClose, children, className = "", initialFocus, hideTitle }: ModalProps) {
  // Move focus before the background becomes hidden from assistive technology.
  const enter = useCallback(
    (popup: HTMLDivElement | null) => {
      if (popup) (initialFocus?.current ?? popup).focus({ preventScroll: true });
    },
    [initialFocus],
  );
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="scrim" />
        <Dialog.Viewport className="modal-viewport">
          <Dialog.Popup
            className={"modal " + className}
            ref={enter}
            initialFocus={initialFocus}
            finalFocus={false}
          >
            <div className={hideTitle ? "modal-close-only" : "modal-head"}>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Close className="icon-button" aria-label="بستن">
                <X />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface FloatingProps {
  trigger: ReactElement;
  label: string;
  className?: string;
  align?: "start" | "end" | "center";
}

export function Actions({
  trigger,
  label,
  className = "",
  children,
  align = "end",
}: FloatingProps & { children: ReactNode }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner sideOffset={7} align={align} collisionPadding={10} className="float-layer">
          <Menu.Popup aria-label={label} className={"popup actions " + className}>
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export const Action = Menu.Item;
export const Divider = Menu.Separator;

export function Pop({
  trigger,
  label,
  className = "",
  children,
  align = "end",
}: FloatingProps & {
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger render={trigger} />
      <Popover.Portal>
        <Popover.Positioner sideOffset={7} align={align} collisionPadding={10} className="float-layer">
          <Popover.Popup className={"popup " + className} aria-label={label}>
            {children(() => setOpen(false))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface SelectProps<T extends string | number> {
  label: string;
  value: T;
  values: readonly T[];
  render: (value: T) => ReactNode;
  onChange: (value: T) => void;
  className?: string;
}

export function Choice<T extends string | number>({
  label,
  value,
  values,
  render,
  onChange,
  className = "",
}: SelectProps<T>) {
  return (
    <Actions
      label={label}
      align="start"
      trigger={
        <button type="button" className={"field-button " + className}>
          <span className="sr-only">{label} </span>
          {render(value)}
          <ChevronDown className="caret" />
        </button>
      }
    >
      {values.map((option) => (
        <Action key={option} onClick={() => onChange(option)}>
          {render(option)}
          {value === option && <Check className="selection" />}
        </Action>
      ))}
    </Actions>
  );
}
