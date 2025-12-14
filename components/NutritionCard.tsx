import React from 'react';
import { MacroNutrients } from '../types';

interface NutritionCardProps {
  macros: MacroNutrients;
  goals?: MacroNutrients; // Optional goals to show progress bars
}

export const NutritionCard: React.FC<NutritionCardProps> = ({ macros, goals }) => {
  const getItemColor = (key: string) => {
    switch (key) {
      case 'protein': return 'bg-pink-400';
      case 'carbs': return 'bg-violet-400';
      case 'fats': return 'bg-amber-300';
      case 'fiber': return 'bg-emerald-400';
      default: return 'bg-gray-300';
    }
  };

  const renderBar = (label: string, value: number, goal?: number, unit: string = 'g') => {
    const percent = goal ? Math.min(100, (value / goal) * 100) : 0;
    const colorClass = getItemColor(label.toLowerCase());

    return (
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1.5 px-1">
          <span className="capitalize text-gray-500 font-semibold">{label}</span>
          <span className="text-gray-700 font-bold">{value}{unit} {goal && <span className="text-gray-400 text-xs font-normal">/ {goal}{unit}</span>}</span>
        </div>
        {goal && (
          <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-100">
            <div 
              className={`h-full ${colorClass} rounded-full transition-all duration-700 ease-out`} 
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-3xl shadow-xl shadow-pink-100 border border-white">
      <div className="flex items-center justify-between mb-6">
         <h3 className="text-xl font-bold text-heading">Daily Nutrition</h3>
         <div className="text-3xl font-black text-primary">{macros.calories} <span className="text-sm text-gray-400 font-medium">kcal</span></div>
      </div>
      
      {renderBar('protein', macros.protein, goals?.protein)}
      {renderBar('carbs', macros.carbs, goals?.carbs)}
      {renderBar('fats', macros.fats, goals?.fats)}
      {renderBar('fiber', macros.fiber, goals?.fiber)}
    </div>
  );
};