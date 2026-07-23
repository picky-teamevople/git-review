import { auth } from "@/lib/auth";
import { listUserRepos, toUserMessage } from "@/lib/github";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  if (!session?.accessToken) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  try {
    const repos = await listUserRepos(session.accessToken);
    return Response.json({ repos });
  } catch (err) {
    return Response.json(
      { error: "GITHUB_API_ERROR", message: toUserMessage(err) },
      { status: 502 }
    );
  }
}
