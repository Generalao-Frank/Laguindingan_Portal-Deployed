


import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const getStudents = async (values) => {  
    const { data } = await axiosConfig.post("/students/student-list",{
        page: values?.queryKey[1],
        per_page: values?.queryKey[2],
        filter: values?.queryKey[3],
        type: values?.queryKey[4],
    });
    return data;
};

export default function useStudents(page, perPage, filterBy, type="faculty") {    
    return useQuery(["students", page, perPage, filterBy, type], (datas) => getStudents(datas ), {
        keepPreviousData: true,
    });
}
