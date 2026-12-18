import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";

/**
 * Classworks/materials the logged-in user can @-tag inside a message.
 * Students: published classworks from every class they're enrolled in.
 * Faculty: every classwork from the classes they teach.
 *
 * Rows come back message-tag-shaped ({ value, label, category, ...details })
 * so they can be persisted as-is inside the message's `tags` JSON column —
 * the quick-details popup then works from the tag payload alone, even for
 * messages older than the current classwork list.
 */
const fetchTaggable = async () => {
    const { data } = await axiosConfig.get("/messages/taggable-classworks");
    return (Array.isArray(data) ? data : []).map((cw) => ({
        value: cw.id,
        label: cw.title,
        category: "classwork",
        slug: cw.slug,
        type: cw.type,
        term: cw.term,
        due_date: cw.due_date,
        points: cw.points,
        class_id: cw.class_id,
        class_name: cw.class_name,
    }));
};

export default function useTaggableClassworks(enabled = true) {
    return useQuery(["taggable-classworks"], fetchTaggable, {
        enabled,
        staleTime: 5 * 60 * 1000,
        keepPreviousData: true,
    });
}
