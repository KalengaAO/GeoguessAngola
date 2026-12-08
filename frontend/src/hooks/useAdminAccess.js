import { useQuery } from "@tanstack/react-query";
import { getAdminAccess } from "../services/adminService";
import { adminQueryKeys } from "../utils/queryKeys";

export function useAdminAccess(enabled, username) {
    return useQuery({
        queryKey: adminQueryKeys.access(username),
        queryFn: ({ signal }) => getAdminAccess(signal),
        enabled,
        retry: false,
    });
}
