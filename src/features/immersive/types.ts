// Immersive Learning Engine — types V2

export type ImmersiveStatus = "draft" | "published";
export type ImmersiveMediaKind = "microscopy" | "video" | "compare";

export interface ImmersiveHotspot {
  id: string;
  x_pct: number;
  y_pct: number;
  label: string;
  description?: string;
  linked_structure_id?: string;
}

export interface ImmersiveMediaItem {
  id: string;
  kind: ImmersiveMediaKind;
  url: string;
  caption?: string;
  duration_seconds?: number;
}

export interface ImmersiveStructure {
  id: string;
  position: number;
  name: string;
  subtitle?: string;
  stage_url?: string;
  meta: Record<string, string>;
  notes?: string;
  fun_fact?: string;
  hotspots: ImmersiveHotspot[];
  media: ImmersiveMediaItem[];
}

export interface ImmersiveChapter {
  id: string;
  subject_id: string;
  level: string;
  serie?: string;
  title: string;
  subtitle?: string;
  emoji: string;
  cover_url?: string;
  status: ImmersiveStatus;
  structures: ImmersiveStructure[];
}

export type ViewMode = "model" | "layers" | "info";
