import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const getSYDetails = async (id, quarter) => {
    const params = new URLSearchParams();
    if (quarter) params.set("quarter", quarter);
    const qs = params.toString();
    const { data } = await axiosConfig.get(`/schoolyear/${id}${qs ? `?${qs}` : ""}`);
    return data;
};

export default function useSYDetails(id, quarter = null) {
    return useQuery(["sy-details", id, quarter], () => getSYDetails(id, quarter), {
        enabled: !!id,
        keepPreviousData: true,
    });
}
