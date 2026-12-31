import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "./api";

// Saving and deleting any area's records. A kind is the first part of their address in the API, such as "contacts".

/** Everything is read again after a save, which is simple and hard to get wrong. */
export function useWrite<Input, Result>(write: (input: Input) => Promise<Result>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: write, onSuccess: () => client.invalidateQueries() });
}

/** The counts for a delete dialog. */
export function useDeleteImpact<T>(kind: string, id: number) {
  return useQuery({
    queryKey: [kind, id, "impact"],
    queryFn: () => api<T>(`/${kind}/${id}/delete-impact`),
    gcTime: 0,
  });
}

/**
 * Leaves the deleted record's own queries alone, so a page that's about to close
 * doesn't refetch it and log a 404.
 */
function useDeleteRecord(kind: string, id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/${kind}/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      client.invalidateQueries({
        predicate: (query) => !(query.queryKey[0] === kind && query.queryKey[1] === id),
      }),
  });
}

/** Ends every delete dialog's message. */
export const CANT_BE_UNDONE = "This can't be undone.";

/** What a record's delete dialog takes. */
export type RemoveProps = { id: number; name: string; onClose: () => void; onDeleted?: () => void };

/** Deletes a record from its dialog, and says how it went. word is what the message calls it, such as "Contact". */
export function useRemove(kind: string, word: string, { id, onClose, onDeleted }: RemoveProps) {
  const remove = useDeleteRecord(kind, id);
  return {
    pending: remove.isPending,
    confirm: async () => {
      try {
        await remove.mutateAsync();
        toast.success(`${word} deleted.`);
        onClose();
        onDeleted?.();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Something went wrong.");
      }
    },
  };
}
