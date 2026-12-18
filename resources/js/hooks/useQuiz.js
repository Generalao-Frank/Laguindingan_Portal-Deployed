import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetch = async ({ queryKey }) => {
    const [, subjectId, year] = queryKey;
    const params = {};
    if (subjectId) params.subject_id = subjectId;
    if (year)      params.year       = year;
    const { data } = await axiosConfig.get("quizzes/", { params });
    return data || [];
};

export default function useQuiz(subjectId = null, year = null) {
    return useQuery(["quiz-list", subjectId, year], fetch, {
        keepPreviousData: true,
        staleTime: 0,
        cacheTime: 0,
    });
}
