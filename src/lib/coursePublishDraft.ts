import { parseCourse, type Course } from "./course";
import { validCourseDraft } from "./courseEditorial";
import { courseRichTextPlain, parseCourseRichText } from "./courseRichText";

/** Interpret only the validated course payload, independent of the admin gate
 * and the optimistic-concurrency check around the actual database write. */
export function decodeCoursePublishDraft(formData:FormData):Course|undefined {
  const topicsValue=formData.get("topics");
  const descriptionValue=formData.get("description");
  const formattedValue=formData.get("richDescription");
  if(typeof topicsValue!=="string" || topicsValue.length>500000 ||
    (descriptionValue!==null && typeof descriptionValue!=="string") ||
    (formattedValue!==null && (typeof formattedValue!=="string" || formattedValue.length>100000)))return;
  const description=(descriptionValue??"").trim();
  if(description.length>8000)return;
  try {
    const topics:unknown=JSON.parse(topicsValue);
    if(!validCourseDraft(topics))return;
    const richDescription=formattedValue ? parseCourseRichText(JSON.parse(formattedValue)) : undefined;
    if(formattedValue && (!richDescription || courseRichTextPlain(richDescription).length>8000))return;
    return parseCourse({
      description:richDescription ? courseRichTextPlain(richDescription) : description,
      richDescription, topics,
    });
  } catch { return undefined; }
}
