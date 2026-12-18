import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchSummary = async (id) => {
    const { data } = await axiosConfig.get(`/admin/student-summary/${id}`);
    return data || {};
};

export default function useAdminStudentSummary(id) {
    return useQuery(["admin-student-summary", id], () => fetchSummary(id), {
        enabled: !!id,
        keepPreviousData: false,
    });
}
