import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/UI/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "~/components/UI/drawer";
import { useMediaQuery } from "usehooks-ts";

const IngredientPopover = ({
  isOpen,
  setIsOpen,
  onCancel,
  children,
}: {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onCancel: () => void;
  children: JSX.Element;
}) => {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      onCancel();
    }
  };

  return isDesktop ? (
    <Dialog open={isOpen} onOpenChange={onOpenChange} modal={true}>
      <DialogContent variant="bare">
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col gap-2 overflow-y-auto rounded-lg border bg-white p-8 shadow-lg dark:bg-slate-950 sm:rounded-lg">
          <DialogDescription visuallyHidden>Ingredient modal</DialogDescription>
          <DialogTitle size="sm">Edit Ingredient</DialogTitle>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  ) : (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit Ingredient</DrawerTitle>
          <DrawerDescription visuallyHidden>
            Ingredient Drawer
          </DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default IngredientPopover;
