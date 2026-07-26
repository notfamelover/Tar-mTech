import type { LatLng } from "@/shared/types/geo";

export type GeocodeResult = {
  id: string;
  label: string;
  point: LatLng;
};

type NominatimItem = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");
  url.searchParams.set("addressdetails", "0");

  const response = await fetch(url.toString(), {
    signal,
    headers: {
      Accept: "application/json",
      "Accept-Language": "tr",
    },
  });

  if (!response.ok) {
    throw new Error("Konum araması başarısız oldu.");
  }

  const data = (await response.json()) as NominatimItem[];

  return data.map((item) => ({
    id: String(item.place_id),
    label: item.display_name,
    point: {
      lat: Number(item.lat),
      lng: Number(item.lon),
    },
  }));
}
