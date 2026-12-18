import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchClassroomStudents = async (classId) => {
    const { data } = await axiosConfig.get(`get-radar-scan/${classId}`);
    return data || [];
};

export default function useRadarScan({ classId, lat, lng }) {
    console.log("Fetching radar scan for classId:", classId, "at location:", lat, lng);
    return useQuery(
        ["classroom-student-list", classId],
        () => fetchClassroomStudents(classId),
        {
            keepPreviousData: true,
           // refetchInterval: 5000,
            enabled: Boolean(classId && lat && lng),
        }
    );
}
