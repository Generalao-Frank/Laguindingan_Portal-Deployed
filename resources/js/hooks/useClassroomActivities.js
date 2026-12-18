import { useInfiniteQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const PER_PAGE = 15;

const fetchActivities = async (slug, page, type) => {
    const { data } = await axiosConfig.get(
        `faculties/classroom-activities/${slug}`,
        {
            params: {
                page,
                per_page: PER_PAGE,
                ...(type && type !== "ALL" ? { type } : {}),
            },
        },
    );
    return data; // Laravel paginator: { data, current_page, last_page, total, ... }
};

export default function useClassroomActivities(slug, type = "ALL", enabled = true) {
    return useInfiniteQuery(
        ["classroom-activities", slug, type],
        ({ pageParam = 1 }) => fetchActivities(slug, pageParam, type),
        {
            enabled: Boolean(enabled && slug),
            keepPreviousData: true,
            getNextPageParam: (lastPage) =>
                lastPage && lastPage.current_page < lastPage.last_page
                    ? lastPage.current_page + 1
                    : undefined,
        },
    );
}
