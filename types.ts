export interface Adjustments {
  exposure: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  temperature: number; // -100 to 100 (Blue to Orange)
  tint: number; // -100 to 100 (Green to Magenta)
  brightness: number; // -100 to 100
  sepia: number; // 0 to 100
  blur: number; // 0 to 20
  sharpness: number; // 0 to 100
  vignette: number; // 0 to 100
  // New Tools
  grain: number; // 0 to 100
  lutOpacity: number; // 0 to 100
  lutSrc: string | null; // Data URL or Image URL for the overlay
}

export interface Preset {
  id: string;
  name: string;
  filter: Partial<Adjustments>;
}

export interface AIAnalysisResult {
  tags: string[];
  caption: string;
  technicalAssessment: string;
}

export enum Tab {
  ADJUST = 'ADJUST',
  GRADING = 'GRADING',
  PRESETS = 'PRESETS',
  AI = 'AI'
}