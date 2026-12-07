"use client";

import { useEffect, useId, useRef } from "react";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, pointerWithin, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, Plus, Trash, X } from "lucide-react";
import { SessionIcon, WorkoutShape, ZONE_FILL } from "@/components/program/ProgramVisuals";
import {
  describeSteps,
  fmtMinutes,
  hasSteps,
  SESSION_INFO,
  SESSION_TYPES,
  sessionMinutes,
  STEP_LABEL,
  uid,
  ZONE_LABEL,
  type Session,
  type SessionType,
  type Step,
  type Zone,
} from "@/lib/programs";

const ZONES: Zone[] = [1, 2, 3, 4, 5];

// Steps differ in height (an interval row is much taller), and closestCenter alone flips back to
// the dragged row's own slot when a short row is held over the middle of a tall one. The row under
// the pointer wins; closestCenter covers keyboard drags, which have no pointer.
const stepCollision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

function ZonePicker({ value, onChange, label }: { value: Zone; onChange: (z: Zone) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {ZONES.map((z) => (
        <button
          key={z}
          type="button"
          role="radio"
          aria-checked={value === z}
          title={`Vùng ${z}: ${ZONE_LABEL[z]}`}
          onClick={() => onChange(z)}
          className={`h-8 w-8 rounded-lg text-xs font-extrabold transition ${value === z ? "scale-105 text-ink shadow-card ring-2 ring-ink" : "text-ink/70 opacity-60 hover:opacity-100"}`}
          style={{ background: ZONE_FILL[z] }}
        >
          {z}
        </button>
      ))}
    </div>
  );
}

function NumberField({ label, value, onChange, step = 1, min = 0, max = 600, suffix }: { label: string; value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number; suffix?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[11px] font-semibold text-muted">
      {label}
      <span className="flex items-center gap-1">
        <input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ""}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
          className="field w-20 px-2.5 py-1.5 text-sm font-bold text-ink"
        />
        {suffix && <span className="text-xs text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

function StepRow({ step, onChange, onRemove }: { step: Step; onChange: (s: Step) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card relative flex gap-2 p-3 ${isDragging ? "z-10 shadow-lift" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Kéo để đổi thứ tự: ${STEP_LABEL[step.kind]}`}
        className="-ml-1 grid w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted hover:bg-surface active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: ZONE_FILL[step.zone] }} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={step.kind}
            onChange={(e) => {
              const kind = e.target.value as Step["kind"];
              onChange(kind === "interval" ? { ...step, kind, reps: step.reps ?? 4, restMinutes: step.restMinutes ?? 2, restZone: step.restZone ?? 1 } : { ...step, kind });
            }}
            aria-label="Loại bước"
            className="rounded-lg border border-line bg-bg px-2 py-1 text-sm font-bold"
          >
            {(Object.keys(STEP_LABEL) as Step["kind"][]).map((k) => (
              <option key={k} value={k}>
                {STEP_LABEL[k]}
              </option>
            ))}
          </select>
          <input
            value={step.label ?? ""}
            onChange={(e) => onChange({ ...step, label: e.target.value || undefined })}
            maxLength={40}
            placeholder="Ghi chú ngắn (không bắt buộc)"
            aria-label="Ghi chú cho bước"
            className="field min-w-0 flex-1 px-2.5 py-1 text-sm"
          />
          <button type="button" onClick={onRemove} aria-label="Xóa bước" className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-orange-soft hover:text-orange-deep">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          {step.kind === "interval" && <NumberField label="Số lượt" value={step.reps ?? 1} onChange={(reps) => onChange({ ...step, reps: Math.round(reps) || 1 })} min={1} max={50} suffix="×" />}
          <NumberField label={step.kind === "interval" ? "Mỗi lượt" : "Thời gian"} value={step.minutes} step={0.5} min={0.5} onChange={(minutes) => onChange({ ...step, minutes })} suffix="phút" />
          <div className="flex flex-col gap-1 text-[11px] font-semibold text-muted">
            Cường độ
            <ZonePicker value={step.zone} onChange={(zone) => onChange({ ...step, zone })} label="Cường độ" />
          </div>
        </div>
        {step.kind === "interval" && (
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 rounded-lg bg-surface p-2">
            <NumberField label="Nghỉ giữa lượt" value={step.restMinutes ?? 0} step={0.5} onChange={(restMinutes) => onChange({ ...step, restMinutes })} suffix="phút" />
            <div className="flex flex-col gap-1 text-[11px] font-semibold text-muted">
              Cường độ khi nghỉ
              <ZonePicker value={step.restZone ?? 1} onChange={(restZone) => onChange({ ...step, restZone })} label="Cường độ khi nghỉ" />
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

type Props = {
  session: Session;
  where: string;
  onChange: (s: Session) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onClose: () => void;
};

/** Drawer (bottom sheet on phones) for one session. Changes apply live to the calendar. */
export function SessionEditor({ session: s, where, onChange, onDelete, onDuplicate, onClose }: Props) {
  const titleId = useId();
  const first = useRef<HTMLInputElement>(null);
  // Latest onClose without re-running the mount effect (which would steal focus on every edit).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setType = (type: SessionType) => {
    if (type === s.type) return;
    const info = SESSION_INFO[type];
    const keepTitle = s.title !== SESSION_INFO[s.type].label;
    onChange({
      ...s,
      type,
      title: keepTitle ? s.title : info.label,
      steps: hasSteps(type) ? (s.steps.length ? s.steps : info.defaultSteps().map((x) => ({ ...x, id: uid() }))) : [],
      minutes: hasSteps(type) ? s.minutes : s.steps.length ? sessionMinutes(s) : info.defaultMinutes,
    });
  };
  const setStep = (i: number, st: Step) => onChange({ ...s, steps: s.steps.map((x, j) => (j === i ? st : x)) });
  const addStep = (kind: Step["kind"]) => {
    const base: Step = { id: uid(), kind, minutes: kind === "interval" ? 2 : 10, zone: kind === "interval" ? 4 : kind === "steady" ? 2 : 1 };
    const step = kind === "interval" ? { ...base, reps: 4, restMinutes: 2, restZone: 1 as Zone } : base;
    const steps = [...s.steps];
    const cooldown = steps.findIndex((x) => x.kind === "cooldown");
    if (kind !== "cooldown" && cooldown >= 0) steps.splice(cooldown, 0, step);
    else steps.push(step);
    onChange({ ...s, steps });
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = s.steps.findIndex((x) => x.id === active.id);
    const to = s.steps.findIndex((x) => x.id === over.id);
    onChange({ ...s, steps: arrayMove(s.steps, from, to) });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end md:items-stretch" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" aria-label="Đóng" onClick={onClose} className="absolute inset-0 bg-night/40 backdrop-blur-[2px]" />
      <div className="relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[1.5rem] bg-bg shadow-lift md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-[1.5rem]">
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <SessionIcon type={s.type} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted">{where}</p>
            <h2 id={titleId} className="truncate text-lg">
              {s.title || SESSION_INFO[s.type].label}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-xl hover:bg-surface">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 pt-5 pb-20">
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-muted">Loại buổi</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {SESSION_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={s.type === t}
                  onClick={() => setType(t)}
                  className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[11px] font-bold transition ${s.type === t ? "bg-surface ring-2 ring-teal" : "hover:bg-surface"}`}
                >
                  <SessionIcon type={t} size="sm" />
                  {SESSION_INFO[t].label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block text-xs font-bold text-muted">
            Tên buổi
            <input ref={first} value={s.title} maxLength={80} onChange={(e) => onChange({ ...s, title: e.target.value })} className="field mt-1 font-bold text-ink" />
          </label>

          {hasSteps(s.type) ? (
            <section aria-label="Các bước của buổi tập">
              <div className="card bg-grad-night p-4 text-white">
                <div className="flex items-baseline justify-between">
                  <p className="text-xs text-white/70">Hình dáng buổi tập</p>
                  <p className="text-lg font-extrabold">{fmtMinutes(sessionMinutes(s))}</p>
                </div>
                <div className="mt-3 rounded-lg bg-white/[0.06] p-2">
                  <WorkoutShape steps={s.steps} height={64} />
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-white/70">{s.steps.length ? describeSteps(s.steps) : "Thêm bước bên dưới."}</p>
              </div>

              {/* A narrow auto-scroll band: the default (20% of the panel) starts scrolling as soon as a
                  step near the bottom is picked up, pulling the list away from where it is dragged. */}
              <DndContext
                id={`steps-${s.id}`}
                sensors={sensors}
                collisionDetection={stepCollision}
                autoScroll={{ threshold: { x: 0, y: 0.08 }, acceleration: 6 }}
                onDragEnd={onDragEnd}
              >
                <SortableContext items={s.steps.map((x) => x.id)} strategy={verticalListSortingStrategy}>
                  <ul className="mt-3 space-y-2">
                    {s.steps.map((st, i) => (
                      <StepRow key={st.id} step={st} onChange={(n) => setStep(i, n)} onRemove={() => onChange({ ...s, steps: s.steps.filter((x) => x.id !== st.id) })} />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(Object.keys(STEP_LABEL) as Step["kind"][]).map((k) => (
                  <button key={k} type="button" onClick={() => addStep(k)} disabled={s.steps.length >= 20} className="btn btn-secondary btn-sm">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {STEP_LABEL[k]}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            s.type !== "rest" && <NumberField label="Thời gian" value={s.minutes} onChange={(minutes) => onChange({ ...s, minutes })} suffix="phút" />
          )}

          {["easy", "long", "interval", "hill", "hike"].includes(s.type) && (
            <NumberField
              label="Quãng đường dự kiến (không bắt buộc)"
              value={s.distanceKm ?? 0}
              step={0.5}
              max={200}
              onChange={(km) => onChange({ ...s, distanceKm: km || undefined })}
              suffix="km"
            />
          )}

          <label className="block text-xs font-bold text-muted">
            Hướng dẫn cho học viên
            <textarea
              value={s.notes ?? ""}
              maxLength={600}
              rows={3}
              onChange={(e) => onChange({ ...s, notes: e.target.value || undefined })}
              placeholder="Ví dụ: giữ nhịp thở đều, nói chuyện được. Đau gối thì đổi sang đạp xe."
              className="field mt-1 resize-y text-sm font-normal text-ink"
            />
          </label>
        </div>

        <footer className="flex items-center gap-2 border-t border-line px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onDuplicate} className="btn btn-secondary btn-sm">
            <Copy className="h-4 w-4" aria-hidden="true" />
            Nhân bản
          </button>
          <button type="button" onClick={onDelete} className="btn btn-sm text-orange-deep hover:bg-orange-soft">
            <Trash className="h-4 w-4" aria-hidden="true" />
            Xóa buổi
          </button>
          <button type="button" onClick={onClose} className="btn btn-primary btn-sm ml-auto">
            Xong
          </button>
        </footer>
      </div>
    </div>
  );
}
