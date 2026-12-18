import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetch = async () => {
    const { data } = await axiosConfig.get("faculty-subjects-overview");
    return Array.isArray(data) ? data : [];
};

export default function useFacultySubjectsOverview() {
    return useQuery(["faculty-subjects-overview"], fetch, {
        keepPreviousData: true,
        staleTime: 1000 * 60,
    });
}
