
import { delay } from "~/utils/helper";
import axiosConfig from "~/utils/axiosConfig";

const createStudentAction = async ({ params }) => {
    let formData = new FormData();
    formData.append("email", params?.email);
    formData.append("fname", params?.fname);
    formData.append("lname", params?.lname);
    formData.append("image", params?.image);
    formData.append("lname", params?.lname);
    formData.append("mname", params?.mname);
    formData.append("phone", params?.phone);
    formData.append("lrn", params?.lrn);
    formData.append("grade_level_id", params?.grade_level_id);
    formData.append("section_id", params?.section_id);
    formData.append("gender", params?.gender ?? "");
    formData.append("guardian_name", params?.guardian_name ?? "");
    formData.append("id", params?.id || '');
    formData.append("user_id", params?.user_id || '');
    await delay(1000);
    return axiosConfig
        .post(`/students`, formData)
        .then((result) => {
            return result;
        })
        .catch((error) => {
            return {'error' : true, 'message' : error?.response ? error.response.data.message : ''};
        });
};

const searchStudents = async ({ params }) => {
    return axiosConfig
        .post(`/students`, params)
        .then((result) => {
            return result;
        })
        .catch((error) => {
            return {'error' : true, 'message' : error?.response ? error.response.data.message : ''};
        });
};

const studentList = async () => {
    await delay(1000);
    Api.fetchStudentApi(params)
        .then((result) => {
            return result?.data;
        })
        .catch((error) => {});
};

export { createStudentAction, studentList, searchStudents };
