import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchOverview = async () => {
    const { data } = await axiosConfig.get(`/admin/dashboard-overview`);
    return data || {};
};

export default function useAdminDashboardOverview() {
    return useQuery(["admin-dashboard-overview"], () => fetchOverview(), {
        keepPreviousData: true,
        staleTime: 60 * 1000,
    });
}
