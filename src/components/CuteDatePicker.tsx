import React, { useState, useRef, useEffect } from "react";
import { CalendarIcon, ChevronDownIcon } from "@/components/icons";

interface CuteDatePickerProps {
  value: string;
  onChange: (date: string) => void;
  label?: string;
  hint?: string;
}

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

export function CuteDatePicker({ value, onChange, label, hint }: CuteDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    if (value) return new Date(value);
    return new Date();
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      setViewDate(new Date(value));
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const formatDisplay = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const weekDay = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()];
    return `${y}年${m}月${day}日 ${weekDay}`;
  };

  const handleSelect = (day: number) => {
    const d = new Date(year, month, day);
    const dateStr = d.toISOString().split("T")[0];
    onChange(dateStr);
    setOpen(false);
  };

  const prevMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const isToday = (day: number) => {
    const d = new Date(year, month, day);
    return d.getTime() === today.getTime();
  };

  const isSelected = (day: number) => {
    if (!value) return false;
    const d = new Date(year, month, day);
    return d.toISOString().split("T")[0] === value;
  };

  const startOffset = firstDay === 0 ? 6 : firstDay - 1; // Monday start

  return (
    <div className="relative" ref={ref}>
      {label && (
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-all duration-200 cursor-pointer group"
      >
        <div className="flex items-center gap-2">
          <CalendarIcon size={16} className="text-slate-400" />
          <span className={value ? "text-slate-800 font-medium" : "text-slate-400"}>
            {value ? formatDisplay(value) : "选择日期"}
          </span>
        </div>
        <ChevronDownIcon
          size={14}
          className={`text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""} group-hover:text-slate-600`}
        />
      </button>
      {hint && (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      )}

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 p-4 animate-in fade-in zoom-in-95 origin-top duration-150">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer text-lg"
            >
              ←
            </button>
            <div className="text-base font-bold text-slate-700">
              {year}年{month + 1}月
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer text-lg"
            >
              →
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS.map((wd, i) => (
              <div
                key={wd}
                className={`text-center text-xs font-semibold py-1 ${
                  i >= 5 ? "text-slate-300" : "text-slate-400"
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const todayFlag = isToday(day);
              const selectedFlag = isSelected(day);
              const d = new Date(year, month, day);
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={`h-9 w-full rounded-full text-sm font-medium transition-all duration-150 cursor-pointer relative
                    ${selectedFlag
                      ? "bg-slate-800 text-white shadow-sm shadow-slate-300 scale-110"
                      : todayFlag
                      ? "bg-slate-100 text-slate-800 font-bold ring-2 ring-slate-400"
                      : isWeekend
                      ? "text-slate-300 hover:bg-slate-50 hover:text-slate-600"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                    }
                  `}
                >
                  {day}
                  {todayFlag && !selectedFlag && (
                    <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-slate-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Today button */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
            <button
              type="button"
              onClick={() => {
                const todayStr = new Date().toISOString().split("T")[0];
                onChange(todayStr);
                setOpen(false);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
            >
              回到今天
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                清除日期
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
