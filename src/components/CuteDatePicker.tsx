import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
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
  const panelRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (value) {
      setViewDate(new Date(value));
    }
  }, [value]);

  useLayoutEffect(() => {
    if (open && ref.current) {
      setRect(ref.current.getBoundingClientRect());
    }
  }, [open]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        ref.current && !ref.current.contains(target) &&
        panelRef.current && !panelRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleScroll = () => {
      if (ref.current) setRect(ref.current.getBoundingClientRect());
    };
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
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

  const toLocalDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const handleSelect = (day: number) => {
    const d = new Date(year, month, day);
    onChange(toLocalDateStr(d));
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
    return toLocalDateStr(d) === value;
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

      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              position: "fixed",
              top: (rect?.bottom ?? 0) + 6,
              left: rect?.left ?? 0,
              width: rect?.width ?? "auto",
            }}
            className="z-[100] rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 p-3 animate-in fade-in zoom-in-95 origin-top duration-150"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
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
                <div key={`empty-${i}`} className="h-8" />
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
                    className={`h-8 w-full rounded-full text-sm font-medium transition-all duration-150 cursor-pointer relative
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
            <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  onChange(toLocalDateStr(new Date()));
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
          </div>,
          document.body
        )}
    </div>
  );
}
