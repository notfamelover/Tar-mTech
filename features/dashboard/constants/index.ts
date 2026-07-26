import { COVERAGE_DEFAULTS } from "@/features/coverage/constants";
import type { MapInteractionMode } from "@/features/map/constants";

export const DASHBOARD_COPY = {
  brand: "TarımTech",
  tagline: "Parsel kapsama rotası",
  categoryEnclosure: "Çevreleme",
  categoryOperation: "Operasyon",
  categoryFertility: "Verimlilik",
  modePan: "Gez",
  modeDraw: "Çiz",
  modeStart: "Başlangıç",
  modeEnd: "Bitiş",
  finishPolygon: "Poligonu bitir",
  computeRoute: "Rotayı hesapla",
  clearRoute: "Rotayı temizle",
  clear: "Temizle",
  clearAll: "Tümünü temizle",
  addRegion: "Yeni bölge",
  regions: "Bölgeler",
  deleteRegion: "Sil",
  status: "Durum",
  closePanel: "Kapat",
  machineWidth: "Makine genişliği (m)",
  parcelLength: "Parsel boyu (m)",
  machineWidthShort: "Genişlik",
  parcelLengthShort: "Boy",
  minPassShort: "Min şerit",
  scanHeading: "Tarama yönü",
  undo: "Geri",
  redo: "İleri",
  coordinates: "Koordinatlar",
  vertices: "Köşeler",
  startPoint: "Başlangıç",
  endPoint: "Bitiş",
  hideRegion: "Gizle",
  showRegion: "Göster",
  emptyRegion: "boş",
  regionLocked: "Aktif operasyon varken bu bölge kilitli",
} as const;

export const INITIAL_MODE: MapInteractionMode = "pan";

export const INITIAL_MACHINE_WIDTH = COVERAGE_DEFAULTS.machineWidthMeters;
export const INITIAL_PARCEL_LENGTH = COVERAGE_DEFAULTS.parcelLengthMeters;

export const COORD_DECIMALS = 8;
