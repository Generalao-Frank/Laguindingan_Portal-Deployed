import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const getQuestions = async (values) => {
    const { data } = await axiosConfig.post("/classroom/question-list", {
        page:       values?.queryKey[1],
        per_page:   values?.queryKey[2],
        class_id:   values?.queryKey[3],
        type:       values?.queryKey[4],
        subject_id: values?.queryKey[5],
        sy_id:      values?.queryKey[6],
        quarter:    values?.queryKey[7],
    });
    return data;
};

export default function useQuestions(page, perPage, id, type = null, subjectId, syId, quarter) {
    return useQuery(
        ["questions", page, perPage, id, type, subjectId, syId, quarter],
        (datas) => getQuestions(datas),
        { keepPreviousData: true },
    );
}
