import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const get = async (url) => {
    const { data } = await axiosConfig.get(url);
    return data || {};
};

export const useStudentHomeInsights = () =>
    useQuery(["student-home-insights"], () => get("student/home-insights"), {
        keepPreviousData: true,
    });

export const useStudentDueWork = () =>
    useQuery(["student-due-work"], () => get("student/due-work"), {
        keepPreviousData: true,
    });

export const useStudentAcademicRecord = () =>
    useQuery(["student-academic-record"], () => get("student/academic-record"), {
        keepPreviousData: true,
    });

export const useStudentActivities = (perPage = 6) =>
    useQuery(
        ["student-activities", perPage],
        () => get(`my-activities?per_page=${perPage}`),
        { keepPreviousData: true },
    );

export const useStudentActivity = (id) =>
    useQuery(["student-activity", id], () => get(`my-activities/${id}`), {
        enabled: !!id,
        keepPreviousData: true,
    });

export const useStudentInstructors = (perPage = 10) =>
    useQuery(
        ["student-instructors", perPage],
        () => get(`my-instructors?per_page=${perPage}`),
        { keepPreviousData: true },
    );
