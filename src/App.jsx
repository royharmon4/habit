import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, Activity, Calendar, Edit2, X, Check, Hash, Archive, Clock, Minus, Trophy } from 'lucide-react';

const MAX_HABITS = 10;
const MAX_FREQUENCY = 8;
const MAX_COUNTER_FREQUENCY = 6;

/**
 * GLOBAL CSS ANIMATIONS & SCROLLBAR HIDERS
 */
const GlobalStyles = () => (
  <style>{`
    @keyframes slideInFromRight { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideInFromLeft { from { transform: translateX(-30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    @keyframes confettiFall {
      0% { transform: translateY(-10vh) rotate(0deg) scale(1); opacity: 1; }
      100% { transform: translateY(100vh) rotate(720deg) scale(0.5); opacity: 0; }
    }

    .anim-slide-right { animation: slideInFromRight 0.3s ease-out forwards; }
    .anim-slide-left { animation: slideInFromLeft 0.3s ease-out forwards; }
    .anim-fade { animation: fadeIn 0.4s ease-out forwards; }
    .anim-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    * { -webkit-tap-highlight-color: transparent; }
  `}</style>
);

/**
 * INITIAL DUMMY DATA
 */
const INITIAL_FIELDS = [
  { id: 'f_1', label: 'Water', type: 'number', unit: 'oz', count: 1, archived: false },
  { id: 'f_2', label: 'Weight', type: 'number', unit: 'lbs', count: 1, archived: false },
  { id: 'f_3', label: 'Vitamins', type: 'boolean', unit: '', count: 1, archived: false },
  { id: 'f_4', label: 'Meals', type: 'boolean', unit: '', count: 3, archived: false },
  { id: 'f_5', label: 'Medications', type: 'boolean', unit: '', count: 4, archived: false },
  { id: 'f_6', label: 'Mood', type: 'number', unit: '/ 10', count: 1, archived: false },
  { id: 'f_7', label: 'Steps', type: 'counter', unit: 'steps', count: 1, goal: 10000, archived: false },
  { id: 'f_8', label: 'Workout Sets', type: 'counter', unit: 'sets', count: 3, goal: 12, archived: false },
  { id: 'f_9', label: 'Glasses of Water', type: 'boolean', unit: '', count: 8, archived: false },
  { id: 'f_10', label: 'Sleep Hours', type: 'number', unit: 'hrs', count: 2, archived: false },
];

/**
 * UTILITIES
 */
const transformValueShape = (val, field) => {
  const targetCount = field.count || 1;
  const defaultVal = field.type === 'boolean' ? false : field.type === 'counter' ? 0 : '';
  const coerce = (v) => {
    if (field.type === 'boolean') return typeof v === 'boolean' ? v : !!v;
    if (field.type === 'counter') {
      const n = Number(v);
      return Number.isNaN(n) ? 0 : n;
    }
    if (v === '') return '';
    const n = Number(v);
    return Number.isNaN(n) ? '' : n;
  };
  if (targetCount === 1) {
    const single = Array.isArray(val) ? val[0] : val;
    return coerce(single ?? defaultVal);
  }
  const currentArr = Array.isArray(val) ? val : val !== undefined && val !== null ? [val] : [];
  return Array.from({ length: targetCount }, (_, i) => coerce(currentArr[i] ?? defaultVal));
};

const getColSpanClass = (f) => {
  if (f.count === 1) return 'col-span-1';
  if (f.type === 'boolean' && f.count <= 3) return 'col-span-2';
  if ((f.type === 'counter' || f.type === 'number') && f.count === 2) return 'col-span-2';
  return 'col-span-3';
};

const isFieldComplete = (field, val) => {
  if (val === undefined || val === null) return false;
  const isMulti = field.count > 1;

  const check = (v) => {
    if (field.type === 'boolean') return v === true;
    if (field.type === 'counter') {
      const targetGoal = field.goal ? Number(field.goal) : 1;
      return Number(v) >= targetGoal;
    }
    return v !== '' && v !== null && v !== undefined;
  };

  if (!isMulti) {
    const singleVal = Array.isArray(val) ? val[0] : val;
    return check(singleVal);
  }

  if (!Array.isArray(val)) return false;
  let completed = 0;
  for (let i = 0; i < field.count; i += 1) {
    if (check(val[i])) completed += 1;
  }
  return completed === field.count;
};

/**
 * COMPONENT: Confetti Celebration
 */
function Confetti({ triggerKey }) {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    if (triggerKey) {
      const colors = ['#34d399', '#3b82f6', '#fbbf24', '#f43f5e', '#a78bfa'];
      const newParticles = Array.from({ length: 60 }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        animationDuration: Math.random() * 2 + 1.5,
        animationDelay: Math.random() * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.5 ? 'rectangle' : 'circle',
      }));
      setParticles(newParticles);

      const timer = setTimeout(() => setParticles([]), 4000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [triggerKey]);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute top-[-20px]"
          style={{
            left: `${p.left}%`,
            width: p.shape === 'rectangle' ? '8px' : '10px',
            height: p.shape === 'rectangle' ? '16px' : '10px',
            backgroundColor: p.color,
            borderRadius: p.shape === 'circle' ? '50%' : '2px',
            animation: `confettiFall ${p.animationDuration}s cubic-bezier(.37,0,.63,1) ${p.animationDelay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

function CompletedTile({ field, val, onClick }) {
  const isMulti = field.count > 1;

  let displayVal = '';
  if (field.type === 'boolean' || isMulti) {
    displayVal = isMulti ? `${field.count}/${field.count}` : 'Done';
  } else {
    const singleVal = Array.isArray(val) ? val[0] : val;
    const goalStr = field.type === 'counter' && field.goal ? `/${field.goal}` : '';
    displayVal = `${singleVal}${goalStr} ${field.unit || ''}`.trim();
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-[88px] bg-emerald-50 border border-slate-200 p-2.5 flex flex-col justify-between transition-all active:scale-95 text-left"
    >
      <span className="text-[11px] font-bold text-emerald-700 truncate w-full">{field.label}</span>
      <div className="flex items-center justify-between w-full gap-1.5 mt-auto">
        <span className="text-sm font-black text-emerald-900 truncate">{displayVal}</span>
        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
          <Check size={14} strokeWidth={3.5} />
        </div>
      </div>
    </button>
  );
}

function FieldDisplay({ field, rawValue }) {
  const isMulti = field.count > 1;
  const val = rawValue;

  const renderValue = () => {
    if (field.type === 'boolean') {
      if (!isMulti) return val ? <Check size={16} strokeWidth={3.5} className="text-emerald-500" /> : <X size={16} className="text-slate-300" />;
      const done = (Array.isArray(val) ? val : []).filter(Boolean).length;
      return <span className="font-black text-sm">{done}/{field.count}</span>;
    }
    if (field.type === 'counter' || field.type === 'number') {
      const goalStr = field.type === 'counter' && field.goal ? `/${field.goal}` : '';
      if (!isMulti) return <span className="font-black text-sm">{val ?? 0}{goalStr}<span className="text-[10px] ml-0.5 text-slate-400">{field.unit}</span></span>;
      const list = Array.isArray(val) ? val : [];
      return <span className="font-black text-sm truncate">{list.length > 0 ? list.join(', ') : '0'}<span className="text-[10px] ml-0.5 text-slate-400">{field.unit}</span></span>;
    }
    return <span className="font-black text-sm">{val ?? '—'}</span>;
  };

  return (
    <div className="bg-white border border-slate-200 p-3 h-[72px] flex flex-col justify-between">
      <span className="text-[10px] font-bold text-slate-500 truncate w-full">{field.label}</span>
      <div className="text-slate-800 flex items-center justify-between">{renderValue()}</div>
    </div>
  );
}

function MetricModal({ isOpen, onClose, onSave, editingField }) {
  const [label, setLabel] = useState('');
  const [type, setType] = useState('number');
  const [unit, setUnit] = useState('');
  const [count, setCount] = useState(1);
  const [goal, setGoal] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLabel(editingField?.label || '');
      setType(editingField?.type || 'number');
      setUnit(editingField?.unit || '');
      setCount(editingField?.count || 1);
      setGoal(editingField?.goal || '');
    }
  }, [isOpen, editingField]);

  if (!isOpen) return null;

  const maxFreq = type === 'counter' ? MAX_COUNTER_FREQUENCY : MAX_FREQUENCY;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[60] flex items-end sm:items-center justify-center sm:p-4 anim-fade">
      <div className="bg-white rounded-t-[2rem] sm:rounded-[2rem] w-full max-w-sm p-6 shadow-2xl anim-slide-up pb-safe">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-black text-slate-900 tracking-tight">{editingField ? 'Edit Habit' : 'New Habit'}</h3>
          <button onClick={onClose} type="button" className="text-slate-400 p-1.5 bg-slate-50 rounded-full active:scale-95 transition-transform"><X size={18} /></button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave({
              label,
              type,
              unit,
              count,
              ...(type === 'counter' && { goal: Number(goal) || 1 }),
            });
          }}
          className="space-y-5"
        >
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {['number', 'boolean', 'counter'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  if (t === 'counter' && count > MAX_COUNTER_FREQUENCY) setCount(MAX_COUNTER_FREQUENCY);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${type === t ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
              >
                {t.replace('boolean', 'Checkbox').charAt(0).toUpperCase() + t.replace('boolean', 'Checkbox').slice(1)}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase ml-1">Habit Name</label>
              <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} className="w-full bg-slate-50 border border-transparent focus:border-blue-500 focus:bg-white rounded-xl p-3 text-sm font-bold outline-none" placeholder="e.g. Water" />
            </div>
            {type !== 'boolean' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase ml-1">Unit</label>
                <input value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full bg-slate-50 border border-transparent focus:border-blue-500 focus:bg-white rounded-xl p-3 text-sm font-bold outline-none" placeholder="e.g. oz" />
              </div>
            )}
            {type === 'counter' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase ml-1">Goal (Target Number)</label>
                <input type="number" value={goal} onChange={(e) => setGoal(e.target.value)} className="w-full bg-slate-50 border border-transparent focus:border-blue-500 focus:bg-white rounded-xl p-3 text-sm font-bold outline-none" placeholder="e.g. 5" />
              </div>
            )}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase ml-1">Frequency (Max {maxFreq})</label>
              <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl">
                <button type="button" onClick={() => setCount(Math.max(1, count - 1))} className="p-2.5 bg-white rounded-lg shadow-sm disabled:opacity-50" disabled={count <= 1}><Minus size={16} /></button>
                <span className="flex-1 text-center font-black text-base">{count}</span>
                <button type="button" onClick={() => setCount(Math.min(maxFreq, count + 1))} className="p-2.5 bg-white rounded-lg shadow-sm disabled:opacity-50" disabled={count >= maxFreq}><Plus size={16} /></button>
              </div>
            </div>
          </div>
          <button type="submit" disabled={!label.trim()} className="w-full bg-slate-900 text-white font-bold py-3.5 rounded-xl active:scale-[0.98] transition-transform shadow-md shadow-slate-900/20 text-sm">Save Habit</button>
        </form>
      </div>
    </div>
  );
}

function FieldInput({ field, values, onChange, onCounterChange, onEdit, onArchive, isCompleted, isFocused, onCollapse }) {
  const count = field.count || 1;
  const val = values[field.id];
  const isMulti = count > 1;

  return (
    <div className={`bg-white border p-2.5 h-[88px] flex flex-col justify-between transition-all ${isCompleted ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'}`}>
      <div className="flex justify-between items-start mb-1">
        <label className="text-[11px] font-bold text-slate-700 leading-tight pr-1 flex-1 min-w-0 truncate">
          {field.label}{' '}
          {(field.type === 'number' || field.type === 'counter') && field.unit && <span className="text-slate-400 font-semibold ml-0.5">({field.unit})</span>}
        </label>
        <div className="flex items-center gap-0.5 -mt-1 -mr-1 flex-shrink-0">
          {isCompleted && isFocused && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCollapse();
              }}
              className="flex items-center gap-1 bg-emerald-100 text-emerald-700 px-2 py-1 mr-1 rounded-md text-[10px] font-black tracking-wider active:scale-95 transition-transform"
            >
              DONE
            </button>
          )}
          <button type="button" onClick={(e) => { e.stopPropagation(); onEdit(field); }} className="text-slate-300 hover:text-blue-500 transition-colors p-1.5 rounded-md active:bg-slate-50"><Edit2 size={12} /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onArchive(field.id); }} className="text-slate-300 hover:text-orange-500 transition-colors p-1.5 rounded-md active:bg-slate-50"><Archive size={12} /></button>
        </div>
      </div>

      <div className="h-9 w-full">
        {field.type === 'boolean' ? (
          isMulti ? (
            <div className="grid gap-1.5 h-full" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
              {Array.from({ length: count }).map((_, i) => {
                const isChecked = Array.isArray(val) ? !!val[i] : false;
                return (
                  <button key={i} type="button" onClick={() => onChange(field.id, !isChecked, i)} className={`h-full rounded-md flex items-center justify-center border transition-all ${isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-slate-50 border-slate-200 text-slate-300 hover:bg-slate-100'}`}>
                    {isChecked ? <Check size={count >= 6 ? 12 : 14} strokeWidth={3.5} /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <button type="button" onClick={() => onChange(field.id, !val)} className={`w-full h-full rounded-md flex items-center justify-center border transition-all ${val ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-300 hover:bg-slate-100'}`}>
              {val ? <Check size={16} strokeWidth={3.5} /> : <div className="w-2 h-2 rounded-full bg-slate-200" />}
            </button>
          )
        ) : field.type === 'counter' ? (
          isMulti ? (
            <div className="flex gap-1.5 h-full">
              {Array.from({ length: count }).map((_, i) => {
                const cur = Array.isArray(val) ? val[i] : 0;
                return (
                  <div key={i} className="flex-1 h-full flex items-center justify-between bg-slate-50 rounded-md border border-slate-200 overflow-hidden">
                    <button type="button" onClick={() => onCounterChange(field.id, i, -1)} className="h-full w-7 flex flex-shrink-0 items-center justify-center bg-slate-200/50 hover:bg-slate-200 text-slate-500 active:bg-slate-300 transition-colors border-r border-slate-200"><Minus size={12} /></button>
                    <span className="flex-1 min-w-0 text-center font-black text-[13px] text-slate-800 truncate px-0.5">{cur || 0}{field.goal && <span className="text-[10px] text-slate-400 ml-0.5">/{field.goal}</span>}</span>
                    <button type="button" onClick={() => onCounterChange(field.id, i, 1)} className="h-full w-7 flex flex-shrink-0 items-center justify-center bg-blue-100/50 hover:bg-blue-100 text-blue-600 active:bg-blue-200 transition-colors border-l border-blue-200"><Plus size={12} /></button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-between bg-slate-50 h-full rounded-md border border-slate-200 overflow-hidden">
              <button type="button" onClick={() => onCounterChange(field.id, null, -1)} className="h-full w-10 flex flex-shrink-0 items-center justify-center bg-slate-200/50 hover:bg-slate-200 text-slate-600 active:bg-slate-300 transition-colors border-r border-slate-200"><Minus size={16} /></button>
              <span className="flex-1 min-w-0 text-center font-black text-[15px] text-slate-800 truncate px-1">{val ?? 0}{field.goal && <span className="text-[11px] text-slate-400 ml-1">/ {field.goal}</span>}</span>
              <button type="button" onClick={() => onCounterChange(field.id, null, 1)} className="h-full w-10 flex flex-shrink-0 items-center justify-center bg-blue-100/50 hover:bg-blue-100 text-blue-600 active:bg-blue-200 transition-colors border-l border-blue-200"><Plus size={16} /></button>
            </div>
          )
        ) : (
          isMulti ? (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar h-full">
              {Array.from({ length: count }).map((_, i) => {
                const curVal = Array.isArray(val) ? val[i] : '';
                return (
                  <input key={i} type="number" step="0.1" value={curVal ?? ''} onChange={(e) => onChange(field.id, e.target.value, i)} placeholder={`#${i + 1}`} className="h-full min-w-[56px] flex-1 bg-slate-50 border border-transparent focus:border-blue-500 focus:bg-white rounded-md text-[13px] font-bold outline-none text-center" />
                );
              })}
            </div>
          ) : (
            <div className="relative h-full">
              <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400"><Hash size={14} /></div>
              <input type="number" step="0.1" value={val ?? ''} onChange={(e) => onChange(field.id, e.target.value)} placeholder="0.0" className="w-full h-full pl-7 pr-2 bg-slate-50 border border-transparent focus:border-blue-500 focus:bg-white rounded-md text-sm font-bold text-slate-800 outline-none select-text" autoComplete="off" />
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [entries, setEntries] = useState([]);
  const [activeTab, setActiveTab] = useState('today');
  const [direction, setDirection] = useState('none');
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState(null);
  const [showMaxHabitsAlert, setShowMaxHabitsAlert] = useState(false);
  const [focusedFieldId, setFocusedFieldId] = useState(null);

  const [confettiKey, setConfettiKey] = useState(0);
  const prevPerfectDay = useRef(false);

  const todayKey = new Date().toDateString();
  const todayEntry = entries.find((e) => e.dateKey === todayKey);
  const activeFields = fields.filter((f) => !f.archived);
  const archivedFields = fields.filter((f) => f.archived);

  const editingField = useMemo(() => fields.find((f) => f.id === editingFieldId), [fields, editingFieldId]);

  const displayValues = useMemo(() => {
    const vals = {};
    fields.forEach((f) => {
      vals[f.id] = todayEntry && todayEntry.values[f.id] !== undefined ? transformValueShape(todayEntry.values[f.id], f) : transformValueShape(undefined, f);
    });
    return vals;
  }, [fields, todayEntry]);

  const { completedCount, totalTodaysHabits } = useMemo(() => {
    let comp = 0;
    let total = activeFields.length;

    fields.forEach((f) => {
      const isLoggedToday = todayEntry && todayEntry.values[f.id] !== undefined;
      const isComplete = isFieldComplete(f, displayValues[f.id]);

      if (f.archived) {
        if (isLoggedToday && isComplete) {
          total += 1;
          comp += 1;
        }
      } else if (isComplete) {
        comp += 1;
      }
    });
    return { completedCount: comp, totalTodaysHabits: total };
  }, [activeFields.length, fields, displayValues, todayEntry]);

  const isPerfectDay = totalTodaysHabits > 0 && completedCount >= totalTodaysHabits;
  const progressPercent = totalTodaysHabits === 0 ? 0 : (completedCount / totalTodaysHabits) * 100;

  useEffect(() => {
    if (focusedFieldId) {
      const field = activeFields.find((f) => f.id === focusedFieldId);
      if (field) {
        const isComplete = isFieldComplete(field, displayValues[field.id]);
        if (isComplete && (field.type === 'boolean' || field.type === 'counter' || isPerfectDay)) {
          const delay = field.type === 'counter' ? 400 : 0;
          const timer = setTimeout(() => {
            setFocusedFieldId((curr) => (curr === field.id ? null : curr));
          }, delay);
          return () => clearTimeout(timer);
        }
      }
    }
    return undefined;
  }, [displayValues, focusedFieldId, activeFields, isPerfectDay]);

  useEffect(() => {
    if (isPerfectDay && !prevPerfectDay.current) {
      setConfettiKey(Date.now());
    }
    prevPerfectDay.current = isPerfectDay;
  }, [isPerfectDay]);

  const handleTabChange = (t) => {
    if (t === activeTab) return;
    const TABS = ['today', 'history', 'archive'];
    setDirection(TABS.indexOf(t) > TABS.indexOf(activeTab) ? 'forward' : 'backward');
    setActiveTab(t);
  };

  const updateTodayValue = (fieldId, newValueFn) => {
    const field = fields.find((f) => f.id === fieldId);
    if (!field) return;

    setEntries((prevEntries) => {
      const existingEntryIndex = prevEntries.findIndex((e) => e.dateKey === todayKey);
      const time = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

      if (existingEntryIndex >= 0) {
        const updatedEntries = [...prevEntries];
        const entry = updatedEntries[existingEntryIndex];
        const oldVal = entry.values[fieldId] !== undefined ? entry.values[fieldId] : transformValueShape(undefined, field);

        updatedEntries[existingEntryIndex] = {
          ...entry,
          time,
          values: { ...entry.values, [fieldId]: newValueFn(oldVal) },
        };
        return updatedEntries;
      }

      const date = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      const baseValues = {};
      fields.forEach((f) => {
        baseValues[f.id] = transformValueShape(undefined, f);
      });

      return [
        {
          id: Date.now(),
          dateKey: todayKey,
          date,
          time,
          values: { ...baseValues, [fieldId]: newValueFn(baseValues[fieldId]) },
        },
        ...prevEntries,
      ];
    });
  };

  const handleInputChange = (fid, val, idx = null) => {
    updateTodayValue(fid, (oldVal) => {
      if (idx !== null) {
        const arr = [...oldVal];
        arr[idx] = val;
        return arr;
      }
      return val;
    });
  };

  const handleCounterChange = (fid, idx, delta) => {
    updateTodayValue(fid, (oldVal) => {
      if (idx !== null) {
        const arr = [...oldVal];
        arr[idx] = Math.max(0, (Number(arr[idx]) || 0) + delta);
        return arr;
      }
      return Math.max(0, (Number(oldVal) || 0) + delta);
    });
  };

  const handleSaveHabit = (data) => {
    if (editingFieldId) {
      setFields((prev) => prev.map((f) => (f.id === editingFieldId ? { ...f, ...data } : f)));
      setEntries((prev) => prev.map((e) => (e.values[editingFieldId] !== undefined ? { ...e, values: { ...e.values, [editingFieldId]: transformValueShape(e.values[editingFieldId], { id: editingFieldId, ...data }) } } : e)));
    } else {
      const nid = `f_${Date.now()}`;
      setFields((prev) => [...prev, { ...data, id: nid, archived: false }]);
    }
    setShowMetricModal(false);
    setEditingFieldId(null);
  };

  return (
    <div className="h-[100dvh] w-full bg-slate-50 font-sans text-slate-800 flex flex-col overflow-hidden select-none relative">
      <GlobalStyles />
      <Confetti triggerKey={confettiKey} />

      <div className="bg-slate-50/90 backdrop-blur-xl flex-shrink-0 z-30 pt-[env(safe-area-inset-top)] relative">
        <div className="max-w-md mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg text-white shadow-md transition-colors duration-500 ${isPerfectDay && activeTab === 'today' ? 'bg-emerald-500 shadow-emerald-500/30' : 'bg-blue-600 shadow-blue-600/20'}`}>
              <Activity size={16} />
            </div>
            <h1 className="text-sm font-black text-slate-900 tracking-tight hidden sm:block">Tracker</h1>
          </div>

          <div className="flex bg-slate-200/60 p-1 rounded-lg">
            {['today', 'history', 'archive'].map((tab) => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                type="button"
                className={`px-2.5 sm:px-3 py-1.5 text-[11px] font-bold rounded-md transition-all capitalize ${activeTab === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              if (activeFields.length >= MAX_HABITS) setShowMaxHabitsAlert(true);
              else {
                setEditingFieldId(null);
                setShowMetricModal(true);
              }
            }}
            type="button"
            className={`p-1.5 rounded-lg border transition-all flex items-center justify-center flex-shrink-0 ${
              activeFields.length >= MAX_HABITS ? 'bg-slate-50 text-slate-300 border-slate-100' : 'bg-white text-blue-600 border-blue-100 shadow-sm active:scale-90'
            }`}
          >
            <Plus size={16} strokeWidth={3} />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-100">
          <div className={`h-full transition-all duration-700 ease-out ${isPerfectDay ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-y-none">
        <div className="max-w-md mx-auto pb-8 h-full">
          {activeTab === 'today' && (
            <div className={`${direction === 'backward' ? 'anim-slide-left' : direction === 'forward' ? 'anim-slide-right' : 'anim-fade'} h-full`}>
              <div className="anim-fade">
                {isPerfectDay && totalTodaysHabits > 0 && (
                  <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-4 flex items-center justify-between text-white anim-slide-up shadow-sm">
                    <div>
                      <h2 className="text-base font-black flex items-center gap-1.5"><Trophy size={16} /> Perfect Day!</h2>
                      <p className="text-[11px] font-medium text-emerald-50 opacity-90 leading-tight mt-0.5">All {totalTodaysHabits} habits completed.</p>
                    </div>
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm shadow-inner">
                      <Check size={20} strokeWidth={4} />
                    </div>
                  </div>
                )}

                {activeFields.length === 0 ? (
                  <div className="text-center py-12 bg-white border-b border-slate-200">
                    <Plus className="mx-auto text-slate-200 mb-2" size={32} />
                    <p className="text-slate-400 text-sm font-bold">Add your first habit</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 grid-flow-row-dense">
                    {activeFields.map((f) => {
                      const isComplete = isFieldComplete(f, displayValues[f.id]);
                      const isFocused = focusedFieldId === f.id;
                      const showCompact = isComplete && !isFocused;

                      const colSpanClass = showCompact ? 'col-span-1' : getColSpanClass(f);

                      return (
                        <div key={f.id} className={colSpanClass}>
                          {showCompact ? (
                            <CompletedTile field={f} val={displayValues[f.id]} onClick={() => setFocusedFieldId(f.id)} />
                          ) : (
                            <div onClick={() => { if (!isFocused) setFocusedFieldId(f.id); }} className="h-full" role="button" tabIndex={0} onKeyDown={() => {}}>
                              <FieldInput
                                field={f}
                                values={displayValues}
                                onChange={handleInputChange}
                                onCounterChange={handleCounterChange}
                                onEdit={(editTarget) => { setEditingFieldId(editTarget.id); setShowMetricModal(true); }}
                                onArchive={(id) => { setFields((prev) => prev.map((m) => (m.id === id ? { ...m, archived: true } : m))); }}
                                isCompleted={isComplete}
                                isFocused={isFocused}
                                onCollapse={() => setFocusedFieldId(null)}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className={`${direction === 'backward' ? 'anim-slide-left' : direction === 'forward' ? 'anim-slide-right' : 'anim-fade'} h-full`}>
              {entries.length === 0 ? (
                <div className="text-center py-16 bg-white border-b border-slate-200">
                  <Clock className="mx-auto text-slate-100 mb-3" size={48} />
                  <p className="text-slate-400 text-sm font-bold">No history yet</p>
                </div>
              ) : (
                entries.map((entry) => {
                  const historyFields = fields.filter((f) => entry.values[f.id] !== undefined);
                  return (
                    <div key={entry.id} className={`bg-white border-b border-slate-200 p-4 anim-fade ${entry.dateKey === todayKey ? 'bg-emerald-50/30' : ''}`}>
                      <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
                        <div className={`p-2 rounded-xl ${entry.dateKey === todayKey ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                          <Calendar size={16} strokeWidth={2.5} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{entry.dateKey === todayKey ? 'Today' : entry.date}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{entry.time}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 grid-flow-row-dense">
                        {historyFields.map((f) => (
                          <div key={f.id} className={getColSpanClass(f)}>
                            <FieldDisplay field={f} rawValue={entry.values[f.id]} />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'archive' && (
            <div className={`${direction === 'backward' ? 'anim-slide-left' : direction === 'forward' ? 'anim-slide-right' : 'anim-fade'} h-full`}>
              {archivedFields.length === 0 ? (
                <div className="text-center py-16 bg-white border-b border-slate-200">
                  <Archive className="mx-auto text-slate-200 mb-3" size={48} />
                  <p className="text-slate-400 text-sm font-bold">No archived habits</p>
                </div>
              ) : (
                <div className="anim-fade flex flex-col">
                  {archivedFields.map((f) => (
                    <div key={f.id} className="bg-white border-b border-slate-200 p-4 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-700">{f.label}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                          {f.type} • {f.count} {f.count > 1 ? 'times' : 'time'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (activeFields.length >= MAX_HABITS) setShowMaxHabitsAlert(true);
                          else setFields((prev) => prev.map((m) => (m.id === f.id ? { ...m, archived: false } : m)));
                        }}
                        type="button"
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${activeFields.length >= MAX_HABITS ? 'bg-slate-50 text-slate-400' : 'bg-blue-50 text-blue-600 active:scale-95'}`}
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <MetricModal
        isOpen={showMetricModal}
        onClose={() => {
          setShowMetricModal(false);
          setEditingFieldId(null);
        }}
        onSave={handleSaveHabit}
        editingField={editingField}
      />

      {showMaxHabitsAlert && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[70] flex items-center justify-center p-4 anim-fade">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center anim-slide-up">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
              <Archive size={24} />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1">Habit Limit Reached</h3>
            <p className="text-slate-500 text-sm font-medium mb-5">
              You are tracking the maximum of {MAX_HABITS} habits. Archive an existing habit to add a new one.
            </p>
            <button onClick={() => setShowMaxHabitsAlert(false)} type="button" className="w-full py-3 bg-slate-900 text-white rounded-xl text-sm font-bold active:scale-[0.98] transition-transform">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
