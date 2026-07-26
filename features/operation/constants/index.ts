import type { SimulationSpeedMultiplier } from "../types";

export const OPERATION_DEFAULTS = {
  plannedSpeedMps: 1.5,
  fuelStartLiters: 40,
  fuelBurnLitersPerMeter: 0.002,
  baseTemperatureC: 42,
  sampleIntervalMeters: 8,
  /** UI telemetry / path flush rate (Hz). Higher = smoother, more React work. */
  uiFlushHz: 10,
  speedMultipliers: [1, 5, 10, 100] as const satisfies readonly SimulationSpeedMultiplier[],
} as const;

export const OPERATION_COPY = {
  title: "Operasyon",
  empty: "Rota hazır bölge yok",
  needRoute: "Önce Çevreleme'de rota hesaplayın",
  start: "Başlat",
  cancel: "İptal",
  running: "Çalışıyor",
  completed: "Tamamlandı",
  cancelled: "İptal edildi",
  ready: "Hazır",
  speed: "Hız",
  temperature: "Sıcaklık",
  fuel: "Yakıt",
  progress: "İlerleme",
  eta: "Tahmini bitiş",
  elapsed: "Geçen süre",
  remaining: "Kalan mesafe",
  samples: "Örnek",
  speedMultiplier: "Simülasyon hızı",
  locked: "Bu bölgede aktif operasyon var",
  anotherRunning: "Başka bir operasyon çalışıyor",
} as const;
