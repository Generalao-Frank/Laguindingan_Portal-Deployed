import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const fetchQueue = async (status) => {
    const { data } = await axiosConfig.get("admin/academic-records", {
        params: { status },
    });
    return data || { records: [], counts: {} };
};

const fetchOne = async (id) => {
    const { data } = await axiosConfig.get(`admin/academic-records/${id}`);
    return data || null;
};

/** Submitted grade sheets awaiting an admin decision. */
export function useAcademicApprovals(status = "pending", options = {}) {
    return useQuery(
        ["academic-approvals", status],
        () => fetchQueue(status),
        { keepPreviousData: true, staleTime: 1000 * 30, ...options },
    );
}

/** The per-student grades inside one submission. */
export function useAcademicSubmission(id, options = {}) {
    return useQuery(
        ["academic-submission", id],
        () => fetchOne(id),
        { enabled: !!id, ...options },
    );
}
