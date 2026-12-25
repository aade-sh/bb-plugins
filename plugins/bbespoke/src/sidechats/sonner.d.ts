// bb gives plugins its own toaster under this name at run time.
declare module "sonner" {
  export const toast: { success(message: string): void };
}
