import { auth } from "@/lib/auth";
import { toRepoErrorMessage } from "@/lib/github";
import { runValidation } from "@/lib/validation/engine";
import type { UploadedSpecFile } from "@/types/spec";

export const runtime = "nodejs";
export const maxDuration = 20; // Vercel Function 제한 시간(초) — PRD 10초 목표 대비 여유 확보

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.accessToken) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const formData = await request.formData();
  const owner = formData.get("owner") as string | null;
  const repo = formData.get("repo") as string | null;
  const fileEntries = formData.getAll("files") as File[];

  if (!owner || !repo) {
    return Response.json({ error: "REPO_REQUIRED" }, { status: 400 });
  }

  const specFiles: UploadedSpecFile[] = await Promise.all(
    fileEntries.map(async (f) => ({
      name: f.name,
      size: f.size,
      content: await f.text(),
    }))
  );

  try {
    const report = await runValidation({
      accessToken: session.accessToken,
      owner,
      repo,
      specFiles,
    });
    return Response.json({ report });
  } catch (err) {
    return Response.json(
      { error: "REPO_ACCESS_ERROR", message: toRepoErrorMessage(err) },
      { status: 502 }
    );
  }
}
