import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

const profile = async () => {
    const { data } = await axiosConfig.get(`/profile`);
    if (!data || typeof data !== "object") return data || [];

    // The API responds with nested { result, profile, user }. Flatten the
    // identity (name/phone from the role record; image/role/email from the
    // user) to the top level so flat consumers (header, ProfilePage) work,
    // while keeping the original nested `profile`/`user` objects intact.
    const u = data.user || {};
    const p = data.profile || {};
    return {
        ...data,
        ...u,
        ...p,
        image: p.image || u.image || null,
        role: u.role || p.role || null,
        email: p.email || u.email || null,
        user_id: u.id ?? null,
        // Always take settings from the users table, never from role profile.
        // Parse if the backend returns a raw JSON string instead of an object.
        settings: typeof u.settings === "string"
            ? (() => { try { return JSON.parse(u.settings); } catch { return null; } })()
            : (u.settings ?? null),
    };
};

export default function useProfile() {
    return useQuery(["profile"], () => profile(), {
        keepPreviousData: true,
        staleTime: 0,           // always treat as stale → refetch on every mount/reload
        refetchOnMount: true,
        refetchOnWindowFocus: false, // don't refetch just from tab switching
    });
}
