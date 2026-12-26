import { toast } from "sonner";

export function notifySuccess(title: string, description?: string) {
  toast.success(title, description ? { description } : undefined);
}

export function notifyError(title: string, description?: string) {
  toast.error(title, description ? { description } : undefined);
}

export function notifyInfo(title: string, description?: string) {
  toast.info(title, description ? { description } : undefined);
}

export async function notifyAction<T>(
  promise: Promise<T>,
  messages: { loading: string; success: string; error?: string },
): Promise<T> {
  const id = toast.loading(messages.loading);
  try {
    const result = await promise;
    toast.success(messages.success, { id });
    return result;
  } catch (error) {
    const detail =
      error instanceof Error && error.message
        ? error.message
        : messages.error ?? "Action failed. Please try again.";
    toast.error(messages.error ?? "Something went wrong", {
      id,
      description: detail !== messages.error ? detail : undefined,
    });
    throw error;
  }
}
