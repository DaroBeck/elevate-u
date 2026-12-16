import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const bucket = process.env.R2_PRIVATE_NOTES_BUCKET;
const client = bucket && bucket !== process.env.R2_BUCKET_NAME && process.env.R2_ACCOUNT_ID &&
  process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
  ? new S3Client({region:"auto", endpoint:`https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID, secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}}) : null;
export const privateNotesConfigured = Boolean(client);
export type NoteFile = "original.pdf" | `p${number}.webp`;
function key(course: string, id: string, file: NoteFile) { return `notes/${course}/${id}/${file}`; }
export async function putNoteAsset(course: string, id: string, file: NoteFile, body: Uint8Array) {
  if (!client) throw new Error("Private notes storage is not connected.");
  await client.send(new PutObjectCommand({
    Bucket: bucket, Key: key(course, id, file), Body: body,
    IfNoneMatch: "*",
    ContentType: file === "original.pdf" ? "application/pdf" : "image/webp",
  }));
}
export async function readNoteAsset(course: string, id: string, file: NoteFile) {
  if (!client) return null;
  try {
    return (await client.send(new GetObjectCommand({Bucket: bucket, Key: key(course,id,file)}))).Body?.transformToWebStream() ?? null;
  } catch { return null; }
}
