import { loginForRole } from "../../../../lib/login";

export async function POST(request: Request) {
  return loginForRole(request, "BARBER");
}
