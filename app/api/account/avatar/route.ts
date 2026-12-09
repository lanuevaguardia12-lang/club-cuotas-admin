import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ profilePhotoDataUrl: "" }, { status: 401 });
  }

  try {
    const { profile } = await getDataService().getAccountProfile(user);

    return Response.json(
      { profilePhotoDataUrl: profile.profilePhotoDataUrl || "" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { profilePhotoDataUrl: "" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
