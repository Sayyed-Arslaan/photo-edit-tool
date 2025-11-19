import React from 'react';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
  resetValue?: number;
}

export const Slider: React.FC<SliderProps> = ({ label, value, min, max, onChange, resetValue = 0 }) => {
  return (
    <div className="mb-4 group">
      <div className="flex justify-between mb-1">
        <label className="text-xs font-medium text-gray-300 uppercase tracking-wider">{label}</label>
        <span 
          onClick={() => onChange(resetValue)}
          className="text-xs text-gray-400 cursor-pointer hover:text-blue-400 font-mono"
        >
          {value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
      />
    </div>
  );
};
