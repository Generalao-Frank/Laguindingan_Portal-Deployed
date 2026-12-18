import { create } from "zustand";
import axiosConfig from "~/utils/axiosConfig";
import dayjs from "dayjs";

const delay = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

const useClassroomStore = create((set) => ({
    isSubmit: false,
    isClear: false,
    formStudent: false,
    attendanceDetails: false,
    attendanceCurrent: null,
    classID: null,
    classroom: null,
    editClasswork: null,
    formClassroom: false,
    formType: null,
    quarter: null,
    submission: false,
    studentSubmission: false,
    classwork_id: null,
    classwork_title: null,
    classwork_points: null,
    classwork_due: null,
    classwork_type: null,
    classwork_quiz_id: null,
    instructions: null,
    currentUser: {
        id: null,
        name: "",
        role: "",
        email: "",
    },
    otherUser: {
        id: null,
        name: "",
        role: "",
        email: "",
    },
    lastConversation: null,
    setField: (key, value) => set(() => ({ [key]: value })),
    storeClassroom: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classroom", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    addStudentClassroom: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classroom-students", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    deleteStudentClassroom: async (params) => {
        await delay(1000);
        return axiosConfig
            .delete("faculties/delete-classroom-students", { data: params })
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    storeClasswork: async (params) => {
        const formData = new FormData();
        // FormData stringifies whatever it is given, so appending null sends the
        // literal "null" — which MySQL reads as 0 and trips the quiz foreign key.
        // Optional ids are simply left out when there is nothing to send.
        if (params?.classworkId) {
            formData.append("classworkId", params.classworkId);
        }
        formData.append("class_id", params?.class_id);
        formData.append("title", params.title);
        formData.append("instructions", params.instructions);
        formData.append("points", params.points || 0);
        if (params?.selectValue) {
            formData.append("quiz_id", params.selectValue);
        }
        if (params?.nonFiles?.length) {
            formData.append("nonFiles", JSON.stringify(params.nonFiles));
        }
        formData.append("is_published", params.is_published);
        formData.append(
            "due_date",
            params.due_date
                ? dayjs(params.due_date).format("YYYY-MM-DD HH:mm:ss")
                : "",
        );

        formData.append("topic", params.topic ?? "");

        // Handle links array properly in FormData
        if (params.links?.length > 0) {
            params.links
                .filter((link) => {
                    // Handle both string and object cases
                    const linkValue =
                        typeof link === "string"
                            ? link
                            : link?.url || link?.link || "";
                    return String(linkValue).trim() !== "";
                })
                .forEach((link) => {
                    // Get the value to append (same logic as above)
                    const linkValue =
                        typeof link === "string"
                            ? link
                            : link?.url || link?.link || "";
                    formData.append("links[]", linkValue);
                });
        } else {
            // Only add empty value if you specifically need to indicate "no links"
            formData.append("links[]", "");
        }

        params?.attachments.forEach((file) => {
            formData.append("attachment_list[]", file);
        });

        formData.append("close_after_due_date", params.close_after_due_date);
        formData.append("type", params.type);
        formData.append("quarter", params.quarter);
        formData.append(
            "cover_image_type",
            params.coverImageType || "selected",
        );
        formData.append(
            "cover_image_selected",
            params.coverImageSelected || "",
        );
        if (params?.coverImageFile instanceof File) {
            formData.append("cover_image_file", params.coverImageFile);
        }
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classwork", formData)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    addTopicClasswork: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classwork-topic", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    updateTopic: async ({ id, ...params }) => {
        return axiosConfig
            .post(`faculties/update-classwork-topic/${id}`, params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    deleteTopic: async (id) => {
        return axiosConfig
            .post(`faculties/delete-classwork-topic/${id}`)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    reorderTopics: async (order) => {
        return axiosConfig
            .post("faculties/reorder-classwork-topics", { order })
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    addTopicClassworkScore: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classwork-topic-score", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    updateQuizQuestionScore: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/update-quiz-question-score", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    updateClassroomSettings: async (values) => {
        const formData = new FormData();
        formData.append("id", values?.class_id);
        formData.append("class_name", values?.class_name);
        formData.append("section_id", values?.section_id ?? "");
        formData.append("subject_id", values?.subject_id);
        formData.append("quarter", values?.quarter);
        formData.append("show_grade", values?.show_grade);

        // The class-record split is only sent when all three are filled in —
        // the API rejects a partial override rather than skewing the grades.
        if (
            values?.ww_weight != null &&
            values?.pt_weight != null &&
            values?.qa_weight != null
        ) {
            formData.append("ww_weight", values.ww_weight);
            formData.append("pt_weight", values.pt_weight);
            formData.append("qa_weight", values.qa_weight);
        }

        if (values?.heroImage) {
            formData.append("banner_image", values?.heroImage);
        }

        return axiosConfig
            .post("update-classroom-settings", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
                transformRequest: (data) => data,
            })
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    storeAcademicRecords: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-academic-records", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    deleteClasswork: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/delete-classwork", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    storeQuestion: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("store-question", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    manualAttendance: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("manual-attendance", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    storeQuizes: async (params) => {
        await delay(1000);
        const isFormData = params instanceof FormData;

        return axiosConfig
            .post(
                "quizzes",
                params,
                isFormData
                    ? {
                          headers: {
                              "Content-Type": "multipart/form-data",
                          },
                          transformRequest: (data) => data,
                      }
                    : undefined,
            )
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    approveRequest: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("approve-request", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    // In your classroom store
    addBulkClassworkScores: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("faculties/store-classwork-topic-score-bulk", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    logoutAction: async () => {
        return axiosConfig
            .post("logout")
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
    storeGrouping: async (params) => {
        await delay(1000);
        return axiosConfig
            .post("groups", params)
            .then((result) => result)
            .catch((error) => ({
                error: true,
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Unknown error",
            }));
    },
}));

export default useClassroomStore;
