"use client";

import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, Globe, Lock, Plus, Share2, Trash, Undo2, X } from "lucide-react";
import { LoadChart, SessionCardBody, SessionIcon, THEME_BG, THEME_CHART } from "@/components/program/ProgramVisuals";
import { SessionEditor } from "@/components/program/SessionEditor";
import { callApi } from "@/lib/client";
import { vnd } from "@/lib/format";
import { blankDraft, firstTenKTemplate, summitReadyTemplate } from "@/lib/program-templates";
import {
  cloneSession,
  cloneWeek,
  DAY_LABELS,
  DAY_NAMES,
  emptyWeek,
  fmtMinutes,
  LIMITS,
  newSession,
  programStats,
  SESSION_INFO,
  SESSION_TYPES,
  SPORT_LABEL,
  SPORTS,
  THEMES,
  weekStats,
  type ProgramDraft,
  type ProgramStructure,
  type Session,
  type SessionType,
  type Sport,
  type Theme,
} from "@/lib/programs";
import { DIFFICULTY_LABEL } from "@/lib/types";

// ---------- state ----------

type State = { draft: ProgramDraft; past: ProgramStructure[]; rev: number };
type Action =
  | { t: "meta"; patch: Partial<Omit<ProgramDraft, "structure">> }
  | { t: "structure"; fn: (s: ProgramStructure) => ProgramStructure; record?: boolean }
  | { t: "undo" }
  | { t: "replace"; draft: ProgramDraft };

function reducer(st: State, a: Action): State {
  switch (a.t) {
    case "meta":
      return { ...st, draft: { ...st.draft, ...a.patch }, rev: st.rev + 1 };
    case "structure": {
      const next = a.fn(st.draft.structure);
      if (next === st.draft.structure) return st;
      return {
        draft: { ...st.draft, structure: next },
        past: a.record === false ? st.past : [...st.past.slice(-49), st.draft.structure],
        rev: st.rev + 1,
      };
    }
    case "undo": {
      if (st.past.length === 0) return st;
      return { draft: { ...st.draft, structure: st.past[st.past.length - 1] }, past: st.past.slice(0, -1), rev: st.rev + 1 };
    }
    case "replace":
      return { draft: a.draft, past: [...st.past, st.draft.structure], rev: st.rev + 1 };
  }
}

// Pure structure edits. Session ids are unique across the program.
const mapWeeks = (s: ProgramStructure, fn: (w: ProgramStructure["weeks"][number], i: number) => ProgramStructure["weeks"][number]) => ({ weeks: s.weeks.map(fn) });

function locate(s: ProgramStructure, sessionId: string) {
  for (const [wi, w] of s.weeks.entries())
    for (const [d, day] of w.days.entries()) {
      const i = day.findIndex((x) => x.id === sessionId);
      if (i >= 0) return { wi, d, i, session: day[i] };
    }
  return null;
}
const withoutSession = (s: ProgramStructure, sessionId: string) => mapWeeks(s, (w) => ({ ...w, days: w.days.map((d) => d.filter((x) => x.id !== sessionId)) }));
const addTo = (s: ProgramStructure, weekId: string, day: number, session: Session, at?: number) =>
  mapWeeks(s, (w) =>
    w.id !== weekId
      ? w
      : { ...w, days: w.days.map((d, i) => (i !== day ? d : at === undefined ? [...d, session] : [...d.slice(0, at), session, ...d.slice(at)])) },
  );
const replaceSession = (s: ProgramStructure, session: Session) =>
  mapWeeks(s, (w) => ({ ...w, days: w.days.map((d) => d.map((x) => (x.id === session.id ? session : x))) }));

// ---------- drag and drop pieces ----------

type DragData = { kind: "palette"; type: SessionType } | { kind: "session"; sessionId: string };
type DropData = { kind: "day"; weekId: string; day: number; week: number } | { kind: "trash" };

const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

function PaletteItem({ type }: { type: SessionType }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `palette:${type}`, data: { kind: "palette", type } satisfies DragData });
  const info = SESSION_INFO[type];
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-label={`Khối ${info.label}. Nhấn Space để kéo vào lịch.`}
      className={`card flex shrink-0 cursor-grab touch-none items-center gap-2.5 p-2 pr-3 transition select-none hover:-translate-y-0.5 hover:shadow-lift active:cursor-grabbing lg:w-full ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <SessionIcon type={type} />
      <div className="min-w-0">
        <p className="text-sm font-bold leading-tight">{info.label}</p>
        <p className="hidden truncate text-[11px] text-muted lg:block">{info.hint}</p>
      </div>
    </div>
  );
}

function SessionChip({ session, onOpen, label }: { session: Session; onOpen: () => void; label: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `session:${session.id}`, data: { kind: "session", sessionId: session.id } satisfies DragData });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-label={`${label}. Enter để sửa, Space để kéo.`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onOpen();
        } else listeners?.onKeyDown?.(e);
      }}
      className={`cursor-grab touch-none rounded-xl transition select-none hover:-translate-y-0.5 hover:shadow-card active:cursor-grabbing ${isDragging ? "opacity-30" : ""}`}
    >
      <SessionCardBody session={session} />
    </div>
  );
}

function DayCell({
  weekId,
  week,
  day,
  sessions,
  onOpen,
  onAdd,
}: {
  weekId: string;
  week: number;
  day: number;
  sessions: Session[];
  onOpen: (id: string) => void;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${weekId}:${day}`, data: { kind: "day", weekId, day, week } satisfies DropData });
  const full = sessions.length >= LIMITS.perDay;
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-36 flex-col gap-1.5 rounded-2xl border p-1.5 transition ${
        isOver ? (full ? "border-orange bg-orange-soft" : "border-teal bg-green-soft/70 ring-2 ring-teal/40") : "border-dashed border-line bg-surface/50"
      }`}
    >
      <p className="px-1 pt-0.5 text-[11px] font-extrabold text-muted">{DAY_LABELS[day]}</p>
      {sessions.map((s) => (
        <SessionChip key={s.id} session={s} onOpen={() => onOpen(s.id)} label={`${s.title}, tuần ${week}, ${DAY_NAMES[day]}`} />
      ))}
      {!full && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Thêm buổi vào tuần ${week}, ${DAY_NAMES[day]}`}
          className="mt-auto grid h-8 place-items-center rounded-xl text-muted transition hover:bg-bg hover:text-ink hover:shadow-xs"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function TrashZone({ active }: { active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: "trash", data: { kind: "trash" } satisfies DropData });
  return (
    <div
      ref={setNodeRef}
      aria-hidden={!active}
      className={`fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-lift transition md:bottom-6 ${
        active ? "opacity-100" : "pointer-events-none opacity-0"
      } ${isOver ? "bg-grad-sun scale-110 text-orange-ink" : "bg-night text-white"}`}
    >
      <Trash className="h-4 w-4" aria-hidden="true" />
      Thả vào đây để xóa
    </div>
  );
}

// ---------- builder ----------

type Props = { programId: string | null; initial: ProgramDraft & { published: boolean } };
type SaveState = { kind: "idle" | "dirty" | "saving" | "saved" | "error"; text?: string };

const TEMPLATES = [
  { key: "blank", label: "Trống", make: blankDraft },
  { key: "summit", label: "Mẫu: Sẵn sàng lên đỉnh (6 tuần)", make: summitReadyTemplate },
  { key: "10k", label: "Mẫu: 10K đầu tiên (4 tuần)", make: firstTenKTemplate },
];

export function ProgramBuilder({ programId, initial }: Props) {
  const { published: initialPublished, ...initialDraft } = initial;
  const [{ draft, past, rev }, dispatch] = useReducer(reducer, { draft: initialDraft, past: [], rev: 0 });
  const [id, setId] = useState(programId);
  const [published, setPublished] = useState(initialPublished);
  const [save, setSave] = useState<SaveState>({ kind: programId ? "saved" : "idle" });
  const [editing, setEditing] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ weekId: string; week: number; day: number } | null>(null);
  const [dragging, setDragging] = useState<DragData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const savedRev = useRef(0);
  const saving = useRef(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const s = draft.structure;
  const stats = programStats(s);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((m) => (m === msg ? null : m)), 2600);
  }, []);

  const doSave = useCallback(
    async (opts: { publish?: boolean } = {}) => {
      if (saving.current) return;
      const atRev = rev;
      const nextPublished = opts.publish ?? published;
      saving.current = true;
      setSave({ kind: "saving" });
      try {
        const body = { ...draft, published: nextPublished };
        const { program } = id
          ? await callApi<{ program: { id: string } }>(`/api/programs/${id}`, { method: "PUT", body })
          : await callApi<{ program: { id: string } }>("/api/programs", { body });
        if (!id) {
          setId(program.id);
          window.history.replaceState(null, "", `/giao-an/${program.id}/sua`);
        }
        setPublished(nextPublished);
        savedRev.current = atRev;
        setSave({ kind: "saved", text: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) });
      } catch (e) {
        setSave({ kind: "error", text: (e as Error).message });
        if (draft.title.trim().length < 3) titleRef.current?.focus();
      } finally {
        saving.current = false;
      }
    },
    [draft, id, published, rev],
  );

  // Autosave once the program exists on the server.
  useEffect(() => {
    if (rev === savedRev.current) return;
    if (!id) {
      setSave((x) => (x.kind === "error" ? x : { kind: "dirty" }));
      return;
    }
    setSave((x) => (x.kind === "saving" ? x : { kind: "dirty" }));
    const t = window.setTimeout(() => doSave(), 1800);
    return () => window.clearTimeout(t);
  }, [rev, id, doSave]);

  // ⌘/Ctrl+S saves; ⌘/Ctrl+Z undoes calendar changes (inputs keep their own undo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        doSave();
      } else if (k === "z" && !e.shiftKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        dispatch({ t: "undo" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doSave]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] } }),
  );

  const dayFull = (weekId: string, day: number) => (s.weeks.find((w) => w.id === weekId)?.days[day].length ?? 0) >= LIMITS.perDay;

  function onDragStart(e: DragStartEvent) {
    setDragging(e.active.data.current as DragData);
  }
  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    const from = active.data.current as DragData | undefined;
    const to = over?.data.current as DropData | undefined;
    if (!from || !to) return;
    if (to.kind === "trash") {
      if (from.kind === "session") {
        dispatch({ t: "structure", fn: (st) => withoutSession(st, from.sessionId) });
        flash("Đã xóa buổi. Bấm Hoàn tác nếu lỡ tay.");
      }
      return;
    }
    if (from.kind === "palette") {
      if (dayFull(to.weekId, to.day)) return flash(`Mỗi ngày tối đa ${LIMITS.perDay} buổi.`);
      dispatch({ t: "structure", fn: (st) => addTo(st, to.weekId, to.day, newSession(from.type)) });
      return;
    }
    const loc = locate(s, from.sessionId);
    if (!loc) return;
    if (s.weeks[loc.wi].id === to.weekId && loc.d === to.day) return;
    if (dayFull(to.weekId, to.day)) return flash(`Mỗi ngày tối đa ${LIMITS.perDay} buổi.`);
    dispatch({ t: "structure", fn: (st) => addTo(withoutSession(st, from.sessionId), to.weekId, to.day, loc.session) });
  }

  const name = (data: unknown) => {
    const d = data as DragData | undefined;
    if (!d) return "buổi tập";
    return d.kind === "palette" ? `khối ${SESSION_INFO[d.type].label}` : (locate(s, d.sessionId)?.session.title ?? "buổi tập");
  };
  const place = (data: unknown) => {
    const d = data as DropData | undefined;
    return !d ? "ngoài lịch" : d.kind === "trash" ? "thùng rác" : `tuần ${d.week}, ${DAY_NAMES[d.day]}`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Đang cầm ${name(active.data.current)}.`,
    onDragOver: ({ active, over }) => `${name(active.data.current)} đang ở trên ${place(over?.data.current)}.`,
    onDragEnd: ({ active, over }) => (over ? `Đã thả ${name(active.data.current)} vào ${place(over.data.current)}.` : `Đã thả ${name(active.data.current)}.`),
    onDragCancel: ({ active }) => `Đã hủy kéo ${name(active.data.current)}.`,
  };

  const editingLoc = editing ? locate(s, editing) : null;
  const overlay = dragging ? (dragging.kind === "palette" ? newSession(dragging.type) : locate(s, dragging.sessionId)?.session) : null;

  const statusText =
    save.kind === "saving"
      ? "Đang lưu…"
      : save.kind === "saved"
        ? `Đã lưu ${save.text ?? ""}`
        : save.kind === "error"
          ? save.text
          : save.kind === "dirty"
            ? id
              ? "Có thay đổi…"
              : "Chưa lưu"
            : "Bản nháp mới";

  return (
    <div className="pb-24">
      {/* Toolbar */}
      <div className="sticky top-16 z-20 -mx-5 border-b border-line bg-bg/95 px-5 py-2.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/giao-an" className="btn btn-sm text-muted hover:bg-surface hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Giáo án</span>
          </Link>
          <p role="status" className={`min-w-0 flex-1 truncate text-xs font-semibold ${save.kind === "error" ? "text-orange-deep" : "text-muted"}`}>
            {statusText}
          </p>
          <button type="button" onClick={() => dispatch({ t: "undo" })} disabled={past.length === 0} className="btn btn-secondary btn-sm" title="Hoàn tác (⌘Z)">
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Hoàn tác</span>
          </button>
          {id && (
            <Link href={`/giao-an/${id}`} className="btn btn-secondary btn-sm">
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Xem trước</span>
            </Link>
          )}
          {id && published && (
            <Link href={`/kham-pha?giao-an=${id}#chia-se`} className="btn btn-secondary btn-sm" title="Chia sẻ lên Khám phá">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Chia sẻ</span>
            </Link>
          )}
          {!id && (
            <button type="button" onClick={() => doSave()} className="btn btn-secondary btn-sm">
              Lưu nháp
            </button>
          )}
          <button type="button" onClick={() => doSave({ publish: !published })} className={`btn btn-sm ${published ? "btn-secondary" : "btn-primary"}`}>
            {published ? <Lock className="h-4 w-4" aria-hidden="true" /> : <Globe className="h-4 w-4" aria-hidden="true" />}
            {published ? "Ẩn" : "Xuất bản"}
          </button>
        </div>
      </div>

      {!id && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-muted">Bắt đầu từ:</span>
          {TEMPLATES.map((t) => (
            <button key={t.key} type="button" onClick={() => dispatch({ t: "replace", draft: t.make() })} className="chip bg-surface px-3 py-1.5 text-sm text-ink hover:bg-green-soft">
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Cover + details */}
      <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="card space-y-4 p-5">
          <textarea
            ref={titleRef}
            value={draft.title}
            onChange={(e) => dispatch({ t: "meta", patch: { title: e.target.value.replace(/\s*\n\s*/g, " ") } })}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            maxLength={LIMITS.title}
            rows={2}
            placeholder="Tên giáo án, ví dụ: 10K đầu tiên trong 4 tuần"
            aria-label="Tên giáo án"
            className="w-full resize-none bg-transparent text-[clamp(1.5rem,3.5vw,2.2rem)] leading-tight font-extrabold tracking-tight placeholder:text-muted/50 focus:outline-none"
          />
          <textarea
            value={draft.summary}
            onChange={(e) => dispatch({ t: "meta", patch: { summary: e.target.value } })}
            maxLength={LIMITS.summary}
            rows={2}
            placeholder="Giáo án này dành cho ai, sau khi tập xong làm được gì?"
            aria-label="Mô tả ngắn"
            className="field resize-y text-sm"
          />
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-xs font-bold text-muted">
              Môn
              <select
                value={draft.sport}
                onChange={(e) => dispatch({ t: "meta", patch: { sport: e.target.value as Sport } })}
                className="mt-1 block rounded-xl border border-line bg-bg px-3 py-2 text-sm font-bold text-ink"
              >
                {SPORTS.map((sp) => (
                  <option key={sp} value={sp}>
                    {SPORT_LABEL[sp]}
                  </option>
                ))}
              </select>
            </label>
            <div className="text-xs font-bold text-muted">
              Độ khó
              <div role="radiogroup" aria-label="Độ khó" className="mt-1 flex rounded-xl border border-line bg-bg p-1">
                {([1, 2, 3] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={draft.level === l}
                    onClick={() => dispatch({ t: "meta", patch: { level: l } })}
                    className={`rounded-lg px-3 py-1 text-sm font-bold ${draft.level === l ? "bg-grad-brand text-green-ink" : "text-muted"}`}
                  >
                    {DIFFICULTY_LABEL[l]}
                  </button>
                ))}
              </div>
            </div>
            <label className="text-xs font-bold text-muted">
              Giá (0 = miễn phí)
              <span className="mt-1 flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  value={draft.priceVnd}
                  onChange={(e) => dispatch({ t: "meta", patch: { priceVnd: Math.max(0, Number(e.target.value) || 0) } })}
                  className="field w-32 px-3 py-2 text-sm font-bold"
                />
                <span className="text-sm text-muted">đ</span>
              </span>
            </label>
            <div className="text-xs font-bold text-muted">
              Màu bìa
              <div role="radiogroup" aria-label="Màu bìa" className="mt-1 flex gap-1.5">
                {THEMES.map((th: Theme) => (
                  <button
                    key={th}
                    type="button"
                    role="radio"
                    aria-checked={draft.theme === th}
                    aria-label={{ brand: "Xanh", sun: "Cam", night: "Đêm" }[th]}
                    onClick={() => dispatch({ t: "meta", patch: { theme: th } })}
                    className={`h-9 w-9 rounded-xl ${THEME_BG[th]} ${draft.theme === th ? "ring-2 ring-ink ring-offset-2" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live cover preview */}
        <div className={`relative overflow-hidden rounded-[1.25rem] p-5 shadow-lift ${THEME_BG[draft.theme]}`}>
          <div className="bg-grad-sun absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-30 blur-2xl" aria-hidden="true" />
          <p className="relative text-xs font-bold opacity-75">
            {SPORT_LABEL[draft.sport]} · {DIFFICULTY_LABEL[draft.level]}
          </p>
          <p className="relative mt-1 line-clamp-2 text-xl leading-tight font-extrabold">{draft.title || "Tên giáo án"}</p>
          <div className="relative mt-3 flex flex-wrap gap-1.5 text-xs font-bold">
            <span className="chip bg-white/20">{stats.weeks} tuần</span>
            <span className="chip bg-white/20">{stats.perWeek} buổi/tuần</span>
            <span className="chip bg-white/20">{stats.hours} giờ</span>
            <span className="chip bg-white/20">{draft.priceVnd ? vnd(draft.priceVnd) : "Miễn phí"}</span>
          </div>
          <div className="relative mt-4">
            <p className="mb-1 text-[11px] font-bold opacity-75">Khối lượng từng tuần</p>
            <LoadChart loads={stats.loads} tone={THEME_CHART[draft.theme]} height={56} linked />
          </div>
        </div>
      </section>

      <DndContext
        id="program-builder"
        sensors={sensors}
        collisionDetection={collision}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: "Nhấn Space để cầm khối, dùng phím mũi tên để di chuyển, Space để thả, Escape để hủy.",
          },
        }}
      >
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
          {/* Palette */}
          <aside aria-label="Các khối buổi tập" className="min-w-0 lg:sticky lg:top-36">
            <p className="mb-2 text-xs font-bold text-muted">
              Kéo khối vào lịch <span className="font-normal lg:hidden">(giữ rồi kéo)</span>
            </p>
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {SESSION_TYPES.map((t) => (
                <PaletteItem key={t} type={t} />
              ))}
            </div>
          </aside>

          {/* Weeks */}
          <div className="min-w-0 space-y-4">
            {s.weeks.map((w, wi) => {
              const ws = weekStats(w);
              return (
                <section key={w.id} id={`tuan-${wi + 1}`} aria-label={`Tuần ${wi + 1}`} className="card scroll-mt-36 p-3 sm:p-4">
                  <header className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="bg-grad-night grid h-9 min-w-9 place-items-center rounded-xl px-2 text-sm font-extrabold text-white">T{wi + 1}</span>
                    <input
                      value={w.focus}
                      maxLength={LIMITS.focus}
                      onChange={(e) =>
                        dispatch({ t: "structure", record: false, fn: (st) => mapWeeks(st, (x) => (x.id === w.id ? { ...x, focus: e.target.value } : x)) })
                      }
                      placeholder="Trọng tâm tuần, ví dụ: Xây nền"
                      aria-label={`Trọng tâm tuần ${wi + 1}`}
                      className="min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 font-bold hover:bg-surface focus:bg-surface focus:outline-none"
                    />
                    <span className="chip bg-surface text-ink">{ws.sessions} buổi</span>
                    <span className="chip bg-surface text-ink">{fmtMinutes(ws.minutes)}</span>
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        aria-label={`Đưa tuần ${wi + 1} lên`}
                        disabled={wi === 0}
                        onClick={() => dispatch({ t: "structure", fn: (st) => ({ weeks: swap(st.weeks, wi, wi - 1) }) })}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Đưa tuần ${wi + 1} xuống`}
                        disabled={wi === s.weeks.length - 1}
                        onClick={() => dispatch({ t: "structure", fn: (st) => ({ weeks: swap(st.weeks, wi, wi + 1) }) })}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Nhân bản tuần ${wi + 1}`}
                        title="Nhân bản tuần"
                        disabled={s.weeks.length >= LIMITS.weeks}
                        onClick={() => dispatch({ t: "structure", fn: (st) => ({ weeks: [...st.weeks.slice(0, wi + 1), cloneWeek(w), ...st.weeks.slice(wi + 1)] }) })}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface disabled:opacity-30"
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa tuần ${wi + 1}`}
                        title="Xóa tuần"
                        disabled={s.weeks.length === 1}
                        onClick={() => {
                          dispatch({ t: "structure", fn: (st) => ({ weeks: st.weeks.filter((x) => x.id !== w.id) }) });
                          flash(`Đã xóa tuần ${wi + 1}. Bấm Hoàn tác nếu lỡ tay.`);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-orange-soft hover:text-orange-deep disabled:opacity-30"
                      >
                        <Trash className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </header>
                  <div className="grid auto-cols-[minmax(7.5rem,1fr)] grid-flow-col gap-1.5 overflow-x-auto pb-1">
                    {w.days.map((sessions, d) => (
                      <DayCell
                        key={d}
                        weekId={w.id}
                        week={wi + 1}
                        day={d}
                        sessions={sessions}
                        onOpen={setEditing}
                        onAdd={() => setPicker({ weekId: w.id, week: wi + 1, day: d })}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
            <button
              type="button"
              disabled={s.weeks.length >= LIMITS.weeks}
              onClick={() => dispatch({ t: "structure", fn: (st) => ({ weeks: [...st.weeks, emptyWeek(`Tuần ${st.weeks.length + 1}`)] }) })}
              className="flex w-full items-center justify-center gap-2 rounded-[1.25rem] border-2 border-dashed border-line py-4 font-bold text-muted transition hover:border-teal hover:text-ink"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Thêm tuần
            </button>
          </div>
        </div>

        <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" }}>
          {overlay ? (
            <div className="w-40 rotate-2 rounded-xl shadow-lift">
              <SessionCardBody session={overlay} />
            </div>
          ) : null}
        </DragOverlay>
        <TrashZone active={dragging?.kind === "session"} />
      </DndContext>

      {notice && (
        <p role="status" className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 rounded-xl bg-night px-4 py-2.5 text-sm font-semibold text-white shadow-lift md:bottom-6">
          {notice}
        </p>
      )}

      {picker && (
        <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Chọn loại buổi">
          <button type="button" aria-label="Đóng" onClick={() => setPicker(null)} className="absolute inset-0 bg-night/40 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-md rounded-t-[1.5rem] bg-bg p-5 shadow-lift sm:rounded-[1.5rem]">
            <div className="flex items-center justify-between">
              <p className="font-bold">
                Thêm vào tuần {picker.week}, {DAY_NAMES[picker.day]}
              </p>
              <button type="button" onClick={() => setPicker(null)} aria-label="Đóng" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-surface">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {SESSION_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  autoFocus={t === "easy"}
                  onClick={() => {
                    const session = newSession(t);
                    dispatch({ t: "structure", fn: (st) => addTo(st, picker.weekId, picker.day, session) });
                    setPicker(null);
                  }}
                  className="card flex items-center gap-2.5 p-2.5 text-left transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <SessionIcon type={t} />
                  <span>
                    <span className="block text-sm font-bold">{SESSION_INFO[t].label}</span>
                    <span className="block text-[11px] text-muted">{SESSION_INFO[t].hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {editingLoc && (
        <SessionEditor
          key={editingLoc.session.id}
          session={editingLoc.session}
          where={`Tuần ${editingLoc.wi + 1} · ${DAY_NAMES[editingLoc.d]}`}
          onChange={(n) => dispatch({ t: "structure", record: false, fn: (st) => replaceSession(st, n) })}
          onDuplicate={() => {
            const w = s.weeks[editingLoc.wi];
            if (w.days[editingLoc.d].length >= LIMITS.perDay) return flash(`Mỗi ngày tối đa ${LIMITS.perDay} buổi.`);
            const copy = cloneSession(editingLoc.session);
            dispatch({ t: "structure", fn: (st) => addTo(st, w.id, editingLoc.d, copy, editingLoc.i + 1) });
            setEditing(copy.id);
          }}
          onDelete={() => {
            dispatch({ t: "structure", fn: (st) => withoutSession(st, editingLoc.session.id) });
            setEditing(null);
            flash("Đã xóa buổi. Bấm Hoàn tác nếu lỡ tay.");
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function swap<T>(arr: T[], a: number, b: number): T[] {
  if (b < 0 || b >= arr.length) return arr;
  const out = [...arr];
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}
