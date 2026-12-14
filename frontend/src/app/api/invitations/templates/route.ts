import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  deleteCustomVideoTemplate,
  loadCustomVideoTemplatesWithETag,
  saveCustomVideoTemplate,
  type CustomVideoTemplate,
} from "@/lib/custom-video-templates";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data } = await loadCustomVideoTemplatesWithETag();
    return NextResponse.json(
      { templates: data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load custom video templates." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }

    const body = (await req.json()) as {
      action?: "save" | "delete";
      template?: CustomVideoTemplate;
      id?: string;
    };

    if (body.action === "save" && body.template) {
      const t = body.template;
      if (!t.id || !t.name || !t.videoUrl) {
        return NextResponse.json(
          { error: "Template name and uploaded MP4 video URL are required." },
          { status: 400 },
        );
      }
      const templates = await saveCustomVideoTemplate(t);
      return NextResponse.json({ ok: true, templates });
    }

    if (body.action === "delete" && body.id) {
      const templates = await deleteCustomVideoTemplate(body.id);
      return NextResponse.json({ ok: true, templates });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed." },
      { status: 500 },
    );
  }
}
