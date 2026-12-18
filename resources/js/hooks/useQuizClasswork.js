import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

/**
 * Fetches quizzes that belong to a specific subject.
 * Used inside classwork forms to list quizzes the teacher can attach.
 *
 * @param {number|string|null} subjectId  – classroom's subject_id
 */
const fetch = async ({ queryKey }) => {
    const [, subjectId] = queryKey;
    const { data } = await axiosConfig.get("quizzes/", {
        params: { subject_id: subjectId },
    });
    return Array.isArray(data) ? data : [];
};

export default function useQuizClasswork(subjectId = null) {
    return useQuery(["quiz-classwork", subjectId], fetch, {
        enabled: !!subjectId,   // don't fetch until we have a subject
        staleTime: 0,
        keepPreviousData: true,
    });
}
