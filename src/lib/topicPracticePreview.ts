export function topicPracticePreviewEnabled(
  env: { VERCEL_ENV?:string; NODE_ENV?:string; ELEVATE_TOPIC_PRACTICE_PREVIEW?:string } = process.env,
) {
  return env.VERCEL_ENV === "preview" ||
    (!env.VERCEL_ENV && (env.NODE_ENV === "development" || env.ELEVATE_TOPIC_PRACTICE_PREVIEW === "1"));
}
