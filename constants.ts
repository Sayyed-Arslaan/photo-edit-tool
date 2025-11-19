import { Adjustments, Preset } from './types';

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  brightness: 0,
  sepia: 0,
  blur: 0,
  sharpness: 0,
  vignette: 0,
  grain: 0,
  lutOpacity: 0,
  lutSrc: null,
};

// Helper to create simple gradient data URIs for built-in LUTs
const createGradient = (colors: string[], direction = 'to bottom right') => {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 100;
  canvas.height = 100;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  
  const grad = ctx.createLinearGradient(0, 0, 100, 100);
  colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
  
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 100, 100);
  return canvas.toDataURL();
};

export const PRESETS: Preset[] = [
  {
    id: 'default',
    name: 'Original',
    filter: DEFAULT_ADJUSTMENTS
  },
  {
    id: 'matte',
    name: 'Matte Black',
    filter: {
      contrast: 10,
      brightness: 5,
      saturation: -20,
      exposure: 5,
      sepia: 10,
      grain: 15
    }
  },
  {
    id: 'vivid',
    name: 'Vivid Warm',
    filter: {
      saturation: 30,
      contrast: 20,
      temperature: 15,
      exposure: 5
    }
  },
  {
    id: 'bw-film',
    name: 'B&W Film',
    filter: {
      saturation: -100,
      contrast: 25,
      grain: 40,
      exposure: 5
    }
  },
  {
    id: 'cinematic',
    name: 'Teal & Orange',
    filter: {
      temperature: -10,
      tint: 10,
      saturation: 10,
      contrast: 15,
      vignette: 30
    }
  },
  {
    id: 'vintage',
    name: 'Vintage',
    filter: {
      sepia: 30,
      contrast: -10,
      brightness: 10,
      saturation: -10,
      vignette: 40,
      grain: 25
    }
  }
];

// Pre-defined LUTs (Gradient Overlays)
export const BUILT_IN_LUTS = [
  { name: 'Sunset', colors: ['#ff9a9e', '#fad0c4'], type: 'Warm' },
  { name: 'Cool Breeze', colors: ['#a1c4fd', '#c2e9fb'], type: 'Cool' },
  { name: 'Emerald', colors: ['#0f2027', '#203a43', '#2c5364'], type: 'Deep' },
  { name: 'Kyoto', colors: ['#dd5e89', '#f7bb97'], type: 'Vibrant' },
  { name: 'Noir', colors: ['#000000', '#434343'], type: 'Mono' },
  { name: 'Golden Hour', colors: ['#f6d365', '#fda085'], type: 'Warm' },
];