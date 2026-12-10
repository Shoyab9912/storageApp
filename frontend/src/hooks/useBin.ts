import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { fileApi } from "@/api/file.api";

const PAGE_LIMIT = 20;

export function useBinFiles() {
  return useInfiniteQuery({
    queryKey: ["bin"],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const res = await fileApi.getBinFiles(
        { cursor: pageParam, limit: PAGE_LIMIT },
        signal,
      );
      return res.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.nextCursor : null,
  });
}

export function useBinMutations() {
  const queryClient = useQueryClient();

  const restoreFileMutation = useMutation({
    mutationFn: (fileId: string) => fileApi.restoreBinFile(fileId),
    onSuccess: async () => {
      toast.success("File restored");
      queryClient.removeQueries({ queryKey: ["files"] });
      queryClient.removeQueries({ queryKey: ["directory"] });
      queryClient.removeQueries({ queryKey: ["directories"] });
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bin"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: (fileId: string) => fileApi.permanentDeleteBinFile(fileId),
    onSuccess: async () => {
      toast.success("File permanently deleted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bin"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  const emptyBinMutation = useMutation({
    mutationFn: () => fileApi.emptyBin(),
    onSuccess: async () => {
      toast.success("Bin emptied");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bin"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  return {
    restoreFileMutation,
    permanentDeleteMutation,
    emptyBinMutation,
  };
}