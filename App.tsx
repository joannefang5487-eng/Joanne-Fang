import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Utensils, 
  Dumbbell, 
  Plus, 
  Camera as CameraIcon,
  Loader2,
  Trash2,
  TrendingUp,
  Activity,
  CheckCircle,
  Heart,
  Calendar,
  Clock,
  ChevronRight,
  Sparkles,
  Zap,
  Settings,
  User,
  Save,
  RefreshCw
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

import { AppView, Meal, Workout, DailyGoal, MacroNutrients, WorkoutExercise, ExerciseSet, UserProfile } from './types';
import { analyzeFoodImage } from './services/geminiService';
import { NutritionCard } from './components/NutritionCard';
import { CameraLogger } from './components/CameraLogger';

// Initial Mock Data with dates spread out for graph demonstration
const INITIAL_MEALS: Meal[] = [
  {
    id: 'm1',
    name: 'Oatmeal & Berries',
    timestamp: Date.now(), // Today
    macros: { calories: 350, protein: 12, carbs: 60, fats: 6, fiber: 8 },
    aiAnalysis: 'Healthy bowl of oats with blueberries.'
  },
  {
    id: 'm2',
    name: 'Grilled Chicken Salad',
    timestamp: Date.now() - 86400000, // Yesterday
    macros: { calories: 450, protein: 40, carbs: 10, fats: 20, fiber: 5 },
    aiAnalysis: 'Fresh salad with grilled chicken.'
  },
  {
    id: 'm3',
    name: 'Avocado Toast',
    timestamp: Date.now() - (86400000 * 2), // 2 days ago
    macros: { calories: 320, protein: 8, carbs: 40, fats: 15, fiber: 6 },
    aiAnalysis: 'Whole grain toast with avocado.'
  },
  {
    id: 'm4',
    name: 'Salmon & Rice',
    timestamp: Date.now() - (86400000 * 2), // 2 days ago (2nd meal)
    macros: { calories: 600, protein: 45, carbs: 50, fats: 25, fiber: 2 },
    aiAnalysis: 'Grilled salmon with jasmine rice.'
  }
];

const INITIAL_GOALS: DailyGoal = {
  calories: 2000,
  protein: 140,
  carbs: 220,
  fats: 60
};

const INITIAL_PROFILE: UserProfile = {
  name: 'Girlie',
  avatarSeed: 'Felix'
};

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  
  // Data States
  const [meals, setMeals] = useState<Meal[]>(INITIAL_MEALS);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [goals, setGoals] = useState<DailyGoal>(INITIAL_GOALS);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  
  // UI States
  const [showCamera, setShowCamera] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // State for Meal Logger
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzedData, setAnalyzedData] = useState<Partial<Meal> | null>(null);

  // State for Workout Logger
  const [isLoggingWorkout, setIsLoggingWorkout] = useState(false);
  const [currentWorkoutName, setCurrentWorkoutName] = useState('');
  const [currentDuration, setCurrentDuration] = useState('');
  const [currentExercises, setCurrentExercises] = useState<WorkoutExercise[]>([]);
  const [newExerciseName, setNewExerciseName] = useState('');

  // Derived state: Daily Totals (Today only)
  const dailyTotals = useMemo(() => {
    const today = new Date().toDateString();
    return meals
      .filter(meal => new Date(meal.timestamp).toDateString() === today)
      .reduce((acc, meal) => ({
        calories: acc.calories + meal.macros.calories,
        protein: acc.protein + meal.macros.protein,
        carbs: acc.carbs + meal.macros.carbs,
        fats: acc.fats + meal.macros.fats,
        fiber: acc.fiber + meal.macros.fiber,
      }), { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 });
  }, [meals]);

  // Derived state: Chart Data (Last 7 Days aligned to calendar)
  const chartData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayString = date.toDateString();
      
      const dayCalories = meals
        .filter(m => new Date(m.timestamp).toDateString() === dayString)
        .reduce((sum, m) => sum + m.macros.calories, 0);
      
      data.push({
        name: date.toLocaleDateString('en-US', { weekday: 'short' }),
        fullDate: dayString,
        cal: dayCalories
      });
    }
    return data;
  }, [meals]);

  // --- Meal Functions ---
  const handleCapture = async (imageSrc: string) => {
    setCapturedImage(imageSrc);
    setShowCamera(false);
    setIsAnalyzing(true);
    setView(AppView.MEAL_LOGGER);

    try {
      const analysis = await analyzeFoodImage(imageSrc);
      setAnalyzedData(analysis);
    } catch (error) {
      alert("Oops! Couldn't analyze the image. Try again?");
      setCapturedImage(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const saveMeal = () => {
    if (analyzedData && analyzedData.macros) {
      const newMeal: Meal = {
        id: Date.now().toString(),
        name: analyzedData.name || 'Yummy Meal',
        timestamp: Date.now(),
        macros: analyzedData.macros as MacroNutrients,
        image: capturedImage || undefined,
        aiAnalysis: analyzedData.aiAnalysis
      };
      setMeals(prev => [newMeal, ...prev]);
      setCapturedImage(null);
      setAnalyzedData(null);
      setView(AppView.DASHBOARD);
    }
  };

  const deleteMeal = (id: string) => {
    setMeals(prev => prev.filter(m => m.id !== id));
  };

  // --- Workout Functions ---
  const startNewWorkout = () => {
    setIsLoggingWorkout(true);
    setCurrentWorkoutName('');
    setCurrentDuration('');
    setCurrentExercises([]);
  };

  const addExerciseToWorkout = () => {
    if (!newExerciseName.trim()) return;
    const newExercise: WorkoutExercise = {
      id: Date.now().toString(),
      name: newExerciseName,
      sets: [{ id: Date.now().toString() + 's', reps: 0, weight: 0 }]
    };
    setCurrentExercises([...currentExercises, newExercise]);
    setNewExerciseName('');
  };

  const addSet = (exerciseId: string) => {
    setCurrentExercises(exercises => exercises.map(ex => {
      if (ex.id === exerciseId) {
        const previousSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [...ex.sets, { 
            id: Date.now().toString(), 
            reps: previousSet ? previousSet.reps : 0, 
            weight: previousSet ? previousSet.weight : 0 
          }]
        };
      }
      return ex;
    }));
  };

  const updateSet = (exerciseId: string, setId: string, field: 'reps' | 'weight', value: string) => {
    setCurrentExercises(exercises => exercises.map(ex => {
      if (ex.id === exerciseId) {
        return {
          ...ex,
          sets: ex.sets.map(s => s.id === setId ? { ...s, [field]: Number(value) } : s)
        };
      }
      return ex;
    }));
  };

  const deleteSet = (exerciseId: string, setId: string) => {
    setCurrentExercises(exercises => exercises.map(ex => {
      if (ex.id === exerciseId) {
        return { ...ex, sets: ex.sets.filter(s => s.id !== setId) };
      }
      return ex;
    }).filter(ex => ex.sets.length > 0)); 
  };

  const saveWorkout = () => {
    if (!currentWorkoutName) {
      alert("Please give your workout a name!");
      return;
    }
    const newWorkout: Workout = {
      id: Date.now().toString(),
      name: currentWorkoutName,
      timestamp: Date.now(),
      exercises: currentExercises,
      durationMinutes: Number(currentDuration) || 0
    };
    setWorkouts([newWorkout, ...workouts]);
    setIsLoggingWorkout(false);
  };

  // --- Profile Functions ---
  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setView(AppView.DASHBOARD);
  };

  const randomizeAvatar = () => {
    const seeds = ['Felix', 'Aneka', 'Zoe', 'Lily', 'Molly', 'Coco', 'Angel', 'Bubbles'];
    const randomSeed = seeds[Math.floor(Math.random() * seeds.length)];
    setProfile(prev => ({ ...prev, avatarSeed: randomSeed }));
  };

  // --- Renderers ---

  const renderDashboard = () => (
    <div className="space-y-6 pb-24 animate-in fade-in duration-500">
      <header className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-3xl font-bold text-heading">Hi, {profile.name}! <span className="inline-block animate-wave">✨</span></h1>
          <p className="text-gray-500 font-medium">Ready to glow up?</p>
        </div>
        <button 
          onClick={() => setView(AppView.PROFILE)}
          className="w-12 h-12 rounded-full bg-pink-100 border-2 border-white shadow-md overflow-hidden hover:scale-105 transition-transform"
        >
           <img 
            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.avatarSeed}&backgroundColor=b6e3f4`} 
            alt="Profile" 
            className="w-full h-full object-cover" 
           />
        </button>
      </header>

      {/* Main Stats Card */}
      <NutritionCard macros={dailyTotals} goals={goals} />

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => setShowCamera(true)}
          className="bg-primary hover:bg-primary-dark transition-all p-5 rounded-3xl flex flex-col items-center justify-center gap-3 text-white shadow-xl shadow-pink-200 group active:scale-95"
        >
          <div className="p-3 bg-white/20 rounded-full group-hover:scale-110 transition-transform">
            <CameraIcon size={28} />
          </div>
          <span className="font-bold">Snap Meal</span>
        </button>
        <button 
          onClick={() => { setView(AppView.WORKOUT_LOGGER); startNewWorkout(); }}
          className="bg-secondary hover:bg-violet-500 transition-all p-5 rounded-3xl flex flex-col items-center justify-center gap-3 text-white shadow-xl shadow-violet-200 group active:scale-95"
        >
          <div className="p-3 bg-white/20 rounded-full group-hover:scale-110 transition-transform">
            <Dumbbell size={28} />
          </div>
          <span className="font-bold">Log Workout</span>
        </button>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-3xl border border-white shadow-xl shadow-pink-50">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-pink-100 text-primary rounded-full">
            <TrendingUp size={20} />
          </div>
          <h3 className="font-bold text-gray-700">Weekly Energy</h3>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorCal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f472b6" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#f472b6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fce7f3" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} />
              <YAxis hide />
              <Tooltip 
                contentStyle={{backgroundColor: '#fff', borderColor: '#fce7f3', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(244, 114, 182, 0.1)'}}
                itemStyle={{color: '#db2777', fontWeight: 'bold'}}
                labelStyle={{color: '#9ca3af', fontSize: '12px'}}
              />
              <Area type="monotone" dataKey="cal" stroke="#f472b6" fillOpacity={1} fill="url(#colorCal)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Meals List */}
      <div>
        <h3 className="font-bold text-heading mb-4 text-lg">Today's Eats</h3>
        <div className="space-y-4">
          {meals.filter(m => new Date(m.timestamp).toDateString() === new Date().toDateString()).length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-dashed border-pink-200 text-center">
              <p className="text-gray-400">No meals logged today! Snap a pic to start.</p>
            </div>
          ) : (
            meals
              .filter(m => new Date(m.timestamp).toDateString() === new Date().toDateString())
              .map(meal => (
              <div key={meal.id} className="bg-white p-4 rounded-3xl border border-white shadow-md shadow-pink-50 flex gap-4 items-center group">
                <div className="w-16 h-16 rounded-2xl bg-pink-50 overflow-hidden flex-shrink-0 border border-pink-100">
                  {meal.image ? (
                    <img src={meal.image} alt={meal.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-pink-300">
                      <Utensils size={24} />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-gray-700 text-base">{meal.name}</h4>
                    <button onClick={() => deleteMeal(meal.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 line-clamp-1 mb-1">{meal.aiAnalysis || 'Quick Add'}</p>
                  <div className="flex gap-3 text-xs font-bold">
                    <span className="text-pink-400">{meal.macros.calories} kcal</span>
                    <span className="text-violet-400">P: {meal.macros.protein}g</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="h-full flex flex-col pt-4 pb-24 px-1 animate-in slide-in-from-right duration-300">
       <div className="flex items-center gap-3 mb-6">
        <button onClick={() => setView(AppView.DASHBOARD)} className="p-3 bg-white shadow-sm rounded-full text-gray-500 hover:text-primary transition-colors">
           <ChevronRight className="rotate-180" size={20} />
        </button>
        <h2 className="text-2xl font-bold text-heading">My Profile</h2>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
        <div className="bg-white p-6 rounded-3xl shadow-lg shadow-pink-50 mb-6 flex flex-col items-center">
            <div className="relative mb-4">
              <div className="w-28 h-28 rounded-full bg-pink-100 border-4 border-white shadow-xl overflow-hidden">
                <img 
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.avatarSeed}&backgroundColor=b6e3f4`} 
                  alt="Profile" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <button 
                onClick={randomizeAvatar}
                className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full shadow-md hover:bg-primary-dark transition-colors"
              >
                <RefreshCw size={16} />
              </button>
            </div>
            
            <div className="w-full space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase ml-2">Display Name</label>
              <input 
                type="text" 
                value={profile.name} 
                onChange={(e) => setProfile({...profile, name: e.target.value})}
                className="w-full bg-gray-50 rounded-2xl px-4 py-3 font-bold text-gray-700 text-center outline-none focus:ring-2 focus:ring-pink-200"
              />
            </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-lg shadow-pink-50 space-y-6">
           <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-pink-100 text-primary rounded-xl">
                 <Settings size={20} />
              </div>
              <h3 className="font-bold text-lg text-gray-800">Daily Goals</h3>
           </div>

           <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                 <label className="text-xs font-bold text-pink-400 uppercase ml-1">Calories</label>
                 <div className="relative">
                    <input 
                      type="number" 
                      value={goals.calories}
                      onChange={(e) => setGoals({...goals, calories: parseInt(e.target.value) || 0})}
                      className="w-full bg-gray-50 rounded-2xl pl-4 pr-8 py-3 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-pink-200"
                    />
                    <span className="absolute right-3 top-3 text-xs text-gray-400 font-medium">kcal</span>
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-xs font-bold text-violet-400 uppercase ml-1">Protein</label>
                 <div className="relative">
                    <input 
                      type="number" 
                      value={goals.protein}
                      onChange={(e) => setGoals({...goals, protein: parseInt(e.target.value) || 0})}
                      className="w-full bg-gray-50 rounded-2xl pl-4 pr-8 py-3 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-violet-200"
                    />
                    <span className="absolute right-3 top-3 text-xs text-gray-400 font-medium">g</span>
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-xs font-bold text-amber-400 uppercase ml-1">Carbs</label>
                 <div className="relative">
                    <input 
                      type="number" 
                      value={goals.carbs}
                      onChange={(e) => setGoals({...goals, carbs: parseInt(e.target.value) || 0})}
                      className="w-full bg-gray-50 rounded-2xl pl-4 pr-8 py-3 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-amber-200"
                    />
                    <span className="absolute right-3 top-3 text-xs text-gray-400 font-medium">g</span>
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-xs font-bold text-emerald-400 uppercase ml-1">Fats</label>
                 <div className="relative">
                    <input 
                      type="number" 
                      value={goals.fats}
                      onChange={(e) => setGoals({...goals, fats: parseInt(e.target.value) || 0})}
                      className="w-full bg-gray-50 rounded-2xl pl-4 pr-8 py-3 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                    <span className="absolute right-3 top-3 text-xs text-gray-400 font-medium">g</span>
                 </div>
              </div>
           </div>
        </div>

        <button 
          onClick={handleProfileUpdate}
          className="w-full mt-6 bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-2xl shadow-xl shadow-pink-200 flex items-center justify-center gap-2 transform active:scale-95 transition-all"
        >
          <Save size={20} />
          Save Changes
        </button>
      </div>
    </div>
  );

  const renderMealAnalysis = () => (
    <div className="h-full flex flex-col pt-4 pb-24 px-1 animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => { setCapturedImage(null); setAnalyzedData(null); setView(AppView.DASHBOARD); }} className="p-3 bg-white shadow-sm rounded-full text-gray-500 hover:text-primary transition-colors">
           <LayoutDashboard size={20} />
        </button>
        <h2 className="text-2xl font-bold text-heading">New Entry</h2>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 px-1">
        {/* Image Preview */}
        <div className="w-full h-72 bg-white rounded-3xl overflow-hidden relative shadow-xl shadow-pink-100 border-4 border-white">
          {capturedImage && (
            <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
          )}
          {isAnalyzing && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-pink-200 rounded-full animate-ping opacity-75"></div>
                <div className="bg-white p-4 rounded-full shadow-lg relative z-10">
                  <Sparkles className="animate-pulse text-primary" size={32} />
                </div>
              </div>
              <p className="text-primary font-bold text-lg animate-pulse">Consulting the nutrition oracle...</p>
            </div>
          )}
        </div>

        {/* Results */}
        {!isAnalyzing && analyzedData && analyzedData.macros && (
          <div className="space-y-6">
             <div className="bg-white p-6 rounded-3xl shadow-lg shadow-pink-50 border border-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">{analyzedData.name}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{analyzedData.aiAnalysis}</p>
                  </div>
                  <div className="bg-green-100 p-2 rounded-full">
                     <Heart className="text-green-500" fill="currentColor" size={20} />
                  </div>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-3xl shadow-md border border-pink-50 flex flex-col items-center justify-center gap-1">
                   <span className="text-pink-400 text-xs font-bold uppercase tracking-wider">Calories</span>
                   <span className="text-3xl font-black text-gray-700">{analyzedData.macros.calories}</span>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-md border border-violet-50 flex flex-col items-center justify-center gap-1">
                   <span className="text-violet-400 text-xs font-bold uppercase tracking-wider">Protein</span>
                   <span className="text-3xl font-black text-gray-700">{analyzedData.macros.protein}g</span>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-md border border-amber-50 flex flex-col items-center justify-center gap-1">
                   <span className="text-amber-400 text-xs font-bold uppercase tracking-wider">Carbs</span>
                   <span className="text-3xl font-black text-gray-700">{analyzedData.macros.carbs}g</span>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-md border border-emerald-50 flex flex-col items-center justify-center gap-1">
                   <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider">Fiber</span>
                   <span className="text-3xl font-black text-gray-700">{analyzedData.macros.fiber}g</span>
                </div>
             </div>

             <button 
                onClick={saveMeal}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-pink-200 flex items-center justify-center gap-2 transform active:scale-95"
              >
                <CheckCircle size={24} />
                Save to Diary
             </button>
             
             <button 
                onClick={() => { setCapturedImage(null); setAnalyzedData(null); setShowCamera(true); }}
                className="w-full bg-white text-gray-500 font-bold py-4 rounded-2xl transition-all border-2 border-gray-100 hover:border-pink-100 hover:text-primary"
              >
                Retake Photo
             </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderWorkoutLogger = () => {
    if (isLoggingWorkout) {
      return (
        <div className="h-full flex flex-col pt-4 pb-24 px-1 animate-in slide-in-from-right duration-300">
           <div className="flex items-center gap-3 mb-6">
            <button onClick={() => setIsLoggingWorkout(false)} className="p-3 bg-white shadow-sm rounded-full text-gray-500 hover:text-primary">
               <ChevronRight className="rotate-180" size={20} />
            </button>
            <h2 className="text-2xl font-bold text-heading">Workout Mode</h2>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-20">
             {/* Header Inputs */}
             <div className="bg-white p-6 rounded-3xl shadow-lg shadow-violet-50 space-y-4">
                <div>
                   <label className="text-xs font-bold text-violet-400 uppercase ml-1">Routine Name</label>
                   <input 
                      type="text" 
                      placeholder="e.g. Leg Day & Glutes" 
                      value={currentWorkoutName}
                      onChange={(e) => setCurrentWorkoutName(e.target.value)}
                      className="w-full text-xl font-bold text-gray-700 placeholder-gray-300 border-b-2 border-violet-100 focus:border-violet-400 outline-none py-2 bg-transparent"
                   />
                </div>
                <div>
                   <label className="text-xs font-bold text-violet-400 uppercase ml-1">Duration (mins)</label>
                   <input 
                      type="number" 
                      placeholder="45" 
                      value={currentDuration}
                      onChange={(e) => setCurrentDuration(e.target.value)}
                      className="w-full text-xl font-bold text-gray-700 placeholder-gray-300 border-b-2 border-violet-100 focus:border-violet-400 outline-none py-2 bg-transparent"
                   />
                </div>
             </div>

             {/* Exercise List */}
             {currentExercises.map((exercise, exIndex) => (
                <div key={exercise.id} className="bg-white p-5 rounded-3xl shadow-md border border-gray-50 animate-in zoom-in-95 duration-200">
                   <div className="flex justify-between items-center mb-4">
                      <h4 className="font-bold text-lg text-gray-700">{exercise.name}</h4>
                      <button 
                        onClick={() => addSet(exercise.id)}
                        className="text-xs font-bold text-primary bg-pink-50 px-3 py-1 rounded-full hover:bg-pink-100"
                      >
                        + Add Set
                      </button>
                   </div>
                   
                   <div className="space-y-2">
                      <div className="grid grid-cols-10 gap-2 text-xs font-bold text-gray-400 mb-1 px-2">
                         <div className="col-span-2">SET</div>
                         <div className="col-span-3">LBS</div>
                         <div className="col-span-3">REPS</div>
                         <div className="col-span-2"></div>
                      </div>
                      {exercise.sets.map((set, index) => (
                         <div key={set.id} className="grid grid-cols-10 gap-2 items-center">
                            <div className="col-span-2 flex justify-center">
                               <div className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-xs font-bold">
                                  {index + 1}
                               </div>
                            </div>
                            <div className="col-span-3">
                               <input 
                                  type="number" 
                                  value={set.weight || ''}
                                  placeholder="0"
                                  onChange={(e) => updateSet(exercise.id, set.id, 'weight', e.target.value)}
                                  className="w-full bg-gray-50 rounded-xl px-3 py-2 text-center font-bold text-gray-700 focus:ring-2 focus:ring-violet-200 outline-none"
                               />
                            </div>
                            <div className="col-span-3">
                               <input 
                                  type="number" 
                                  value={set.reps || ''}
                                  placeholder="0"
                                  onChange={(e) => updateSet(exercise.id, set.id, 'reps', e.target.value)}
                                  className="w-full bg-gray-50 rounded-xl px-3 py-2 text-center font-bold text-gray-700 focus:ring-2 focus:ring-violet-200 outline-none"
                               />
                            </div>
                            <div className="col-span-2 flex justify-end">
                               <button 
                                  onClick={() => deleteSet(exercise.id, set.id)}
                                  className="text-gray-300 hover:text-red-400 p-2"
                               >
                                  <Trash2 size={16} />
                               </button>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
             ))}

             {/* Add Exercise Input */}
             <div className="bg-white/50 p-4 rounded-3xl border-2 border-dashed border-violet-200 flex gap-2">
                <input 
                   type="text" 
                   value={newExerciseName}
                   onChange={(e) => setNewExerciseName(e.target.value)}
                   placeholder="New exercise name..."
                   className="flex-1 bg-transparent px-3 outline-none font-medium text-gray-600 placeholder-gray-400"
                />
                <button 
                   onClick={addExerciseToWorkout}
                   disabled={!newExerciseName}
                   className="bg-secondary text-white p-2 rounded-xl disabled:opacity-50 hover:bg-violet-500 transition-colors"
                >
                   <Plus size={24} />
                </button>
             </div>
          </div>

          <div className="fixed bottom-24 left-0 right-0 px-6 max-w-md mx-auto pointer-events-none">
             <button 
                onClick={saveWorkout}
                className="w-full pointer-events-auto bg-gray-800 text-white font-bold py-4 rounded-2xl shadow-xl shadow-gray-400/50 flex items-center justify-center gap-2 transform active:scale-95 transition-all"
             >
                <CheckCircle className="text-green-400" size={24} />
                Finish Workout
             </button>
          </div>
        </div>
      );
    }

    // List View
    return (
       <div className="h-full flex flex-col pt-4 pb-24 px-1 animate-in fade-in">
         <div className="flex items-center justify-between mb-6">
           <div className="flex items-center gap-3">
             <button onClick={() => setView(AppView.DASHBOARD)} className="p-3 bg-white shadow-sm rounded-full text-gray-500 hover:text-primary transition-colors">
               <LayoutDashboard size={20} />
             </button>
             <h2 className="text-2xl font-bold text-heading">Fitness Log</h2>
           </div>
           <button 
              onClick={startNewWorkout}
              className="bg-secondary hover:bg-violet-500 text-white px-4 py-2 rounded-xl font-bold text-sm shadow-lg shadow-violet-200 flex items-center gap-2"
           >
              <Plus size={16} /> New
           </button>
         </div>

         <div className="flex-1 overflow-y-auto no-scrollbar space-y-4">
            {workouts.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-64 text-center p-6 bg-white rounded-3xl shadow-sm border border-dashed border-violet-200">
                  <div className="bg-violet-50 p-6 rounded-full mb-4">
                     <Dumbbell className="text-violet-300" size={48} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-700">No Workouts Yet</h3>
                  <p className="text-gray-400 mb-6 max-w-xs">Time to hit the gym! Log your first session to track progress.</p>
                  <button onClick={startNewWorkout} className="text-primary font-bold hover:underline">Start Logging</button>
               </div>
            ) : (
               workouts.map(workout => (
                  <div key={workout.id} className="bg-white p-5 rounded-3xl shadow-md border border-white hover:shadow-lg transition-shadow">
                     <div className="flex justify-between items-start mb-3">
                        <div>
                           <h4 className="font-bold text-lg text-gray-800">{workout.name}</h4>
                           <div className="flex gap-3 text-xs text-gray-400 font-medium mt-1">
                              <span className="flex items-center gap-1"><Calendar size={12}/> {new Date(workout.timestamp).toLocaleDateString()}</span>
                              <span className="flex items-center gap-1"><Clock size={12}/> {workout.durationMinutes} mins</span>
                           </div>
                        </div>
                        <div className="bg-violet-50 p-2 rounded-xl">
                           <Zap className="text-secondary" size={20} fill="currentColor" />
                        </div>
                     </div>
                     
                     <div className="space-y-1">
                        {workout.exercises.slice(0, 3).map(ex => (
                           <div key={ex.id} className="text-sm text-gray-600 flex justify-between">
                              <span>{ex.name}</span>
                              <span className="font-bold text-violet-400">{ex.sets.length} sets</span>
                           </div>
                        ))}
                        {workout.exercises.length > 3 && (
                           <div className="text-xs text-gray-400 mt-1 italic">
                              + {workout.exercises.length - 3} more exercises
                           </div>
                        )}
                     </div>
                  </div>
               ))
            )}
         </div>
       </div>
    );
  };

  return (
    <>
      {showCamera && (
        <CameraLogger 
          onCapture={handleCapture} 
          onCancel={() => setShowCamera(false)} 
        />
      )}

      <div className="min-h-screen bg-bg text-text font-sans selection:bg-pink-200 selection:text-pink-700">
        <main className="max-w-md mx-auto min-h-screen relative bg-bg shadow-2xl overflow-hidden border-x border-white/50">
          
          <div className="h-full p-5 overflow-y-auto custom-scrollbar">
            {view === AppView.DASHBOARD && renderDashboard()}
            {view === AppView.MEAL_LOGGER && renderMealAnalysis()}
            {view === AppView.WORKOUT_LOGGER && renderWorkoutLogger()}
            {view === AppView.PROFILE && renderProfile()}
          </div>

          {/* Bottom Navigation */}
          {!showCamera && !isLoggingWorkout && view !== AppView.PROFILE && (
            <div className="absolute bottom-6 left-6 right-6">
              <nav className="bg-white/90 backdrop-blur-xl border border-white/50 rounded-3xl shadow-2xl shadow-pink-100/50 p-2 flex justify-between items-center relative z-40">
                <button 
                  onClick={() => setView(AppView.DASHBOARD)}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl transition-all ${view === AppView.DASHBOARD ? 'text-primary bg-pink-50' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <LayoutDashboard size={24} />
                  <span className="text-[10px] font-bold">Home</span>
                </button>
                
                <button 
                  onClick={() => setShowCamera(true)}
                  className="bg-primary hover:bg-primary-dark text-white rounded-2xl p-4 shadow-lg shadow-pink-300 transition-transform active:scale-95 mx-2"
                >
                  <Plus size={28} strokeWidth={3} />
                </button>

                <button 
                  onClick={() => setView(AppView.WORKOUT_LOGGER)}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl transition-all ${view === AppView.WORKOUT_LOGGER ? 'text-secondary bg-violet-50' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <Activity size={24} />
                  <span className="text-[10px] font-bold">Activity</span>
                </button>
              </nav>
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default App;