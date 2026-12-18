import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchProfile = async (studentId, classSlug) => {
    const url = classSlug
        ? `faculties/student-profile/${studentId}/${classSlug}`
        : `faculties/student-profile/${studentId}`;
    const { data } = await axiosConfig.get(url);
    return data;
};

export default function useStudentProfile(studentId, classSlug, enabled = true) {
    return useQuery(
        ["student-profile", studentId, classSlug || null],
        () => fetchProfile(studentId, classSlug),
        {
            enabled: Boolean(enabled && studentId),
            keepPreviousData: false,
            staleTime: 60 * 1000,
        },
    );
}
