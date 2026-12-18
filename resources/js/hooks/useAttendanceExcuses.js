import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchExcuses = async (classSlug, status) => {
    const params = status && status !== "all" ? { status } : {};
    const { data } = await axiosConfig.get(
        `faculties/attendance-excuses/${classSlug}`,
        { params },
    );
    return data || { excuses: [], pending_count: 0 };
};

export default function useAttendanceExcuses(
    classSlug,
    status = "all",
    options = {},
) {
    return useQuery(
        ["attendance-excuses", classSlug, status],
        () => fetchExcuses(classSlug, status),
        {
            enabled: !!classSlug,
            keepPreviousData: true,
            staleTime: 1000 * 30,
            ...options,
        },
    );
}
