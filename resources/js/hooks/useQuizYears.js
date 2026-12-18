import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetch = async () => {
    const { data } = await axiosConfig.get("quizzes/years");
    return Array.isArray(data) ? data : [];
};

export default function useQuizYears() {
    return useQuery(["quiz-years"], fetch, {
        staleTime: 0,
    });
}
