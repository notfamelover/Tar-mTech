import type { LatLng } from "@/shared/types/geo";

export type GeolocationErrorCode =
  | "unsupported"
  | "denied"
  | "unavailable"
  | "timeout"
  | "unknown";

export class GeolocationRequestError extends Error {
  code: GeolocationErrorCode;

  constructor(code: GeolocationErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "GeolocationRequestError";
  }
}

export function getCurrentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(
        new GeolocationRequestError(
          "unsupported",
          "Tarayıcınız konum servisini desteklemiyor.",
        ),
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(
            new GeolocationRequestError(
              "denied",
              "Konum izni reddedildi.",
            ),
          );
          return;
        }
        if (error.code === error.POSITION_UNAVAILABLE) {
          reject(
            new GeolocationRequestError(
              "unavailable",
              "Konum bilgisi alınamadı.",
            ),
          );
          return;
        }
        if (error.code === error.TIMEOUT) {
          reject(
            new GeolocationRequestError(
              "timeout",
              "Konum isteği zaman aşımına uğradı.",
            ),
          );
          return;
        }
        reject(
          new GeolocationRequestError(
            "unknown",
            "Konum alınırken bir hata oluştu.",
          ),
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12_000,
        maximumAge: 10_000,
      },
    );
  });
}
