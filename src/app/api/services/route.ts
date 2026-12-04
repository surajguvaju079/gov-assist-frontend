import { searchServices } from "@/lib/services";
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return Response.json({
    services: searchServices(
      params.get("q") ?? "",
      params.get("category") ?? "all",
    ),
  });
}
