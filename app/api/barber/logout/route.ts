import { logoutForRole } from "../../../../lib/logout";

export async function POST(request: Request) {
  return logoutForRole(request, "BARBER");
}
