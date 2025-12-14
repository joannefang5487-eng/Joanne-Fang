export interface MacroNutrients {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
}

export interface Meal {
  id: string;
  name: string;
  timestamp: number;
  image?: string; // Base64 string
  macros: MacroNutrients;
  aiAnalysis?: string; // Short description from AI
}

export interface ExerciseSet {
  id: string;
  reps: number;
  weight: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: ExerciseSet[];
}

export interface Workout {
  id: string;
  name: string;
  timestamp: number;
  exercises: WorkoutExercise[];
  durationMinutes: number;
}

export interface DailyGoal {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface UserProfile {
  name: string;
  avatarSeed: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  MEAL_LOGGER = 'MEAL_LOGGER',
  WORKOUT_LOGGER = 'WORKOUT_LOGGER',
  PROFILE = 'PROFILE'
}