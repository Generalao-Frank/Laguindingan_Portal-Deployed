import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

/** Kinder through Grade 6, in school order. */
const fetch = async () => {
    const { data } = await axiosConfig.get("grade-levels");
    return data?.grade_levels || [];
};

export default function useGradeLevels() {
    return useQuery(["grade-level-list"], () => fetch(), {
        keepPreviousData: true,
        staleTime: 5 * 60 * 1000, // rarely changes
    });
}
