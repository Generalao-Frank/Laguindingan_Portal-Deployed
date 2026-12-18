import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

/**
 * Every section in the school, each with its grade level attached so pickers
 * can show "Grade 3 - Sampaguita" without a second lookup.
 */
const fetch = async (gradeLevelId) => {
    const { data } = await axiosConfig.get("sections", {
        params: gradeLevelId ? { grade_level_id: gradeLevelId } : {},
    });
    return data?.sections || [];
};

export default function useSections(gradeLevelId = null) {
    return useQuery(["section-list", gradeLevelId], () => fetch(gradeLevelId), {
        keepPreviousData: true,
    });
}
