"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ClipboardList, ImagePlus, PenLine, Route, X } from "lucide-react";
import { THEME_BG } from "@/components/program/ProgramVisuals";
import type { Theme } from "@/lib/programs";
import { callApi } from "@/lib/client";
import { preparePhoto, uploadFile } from "@/lib/upload-client";
import { MAX_PHOTOS_PER_POST, MAX_POST_TEXT } from "@/lib/uploads";

type Picked = { key: string; file: File; preview: string; alt: string };
export type EarnedAchievement = { code: string; name: string };

type Props = {
  tours: { slug: string; title: string }[];
  defaultTour?: string;
  /** The author's published programs, which they can attach to the post. */
  programs?: { id: string; title: string; theme: Theme }[];
  defaultProgram?: string;
};

export function PostComposer({ tours, defaultTour, programs = [], defaultProgram }: Props) {
  const router = useRouter();
  const ids = useId();
  const photoInput = useRef<HTMLInputElement>(null);
  const gpxInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [gpx, setGpx] = useState<File | null>(null);
  const [tour, setTour] = useState(tours.some((t) => t.slug === defaultTour) ? defaultTour! : "");
  const [program, setProgram] = useState(programs.some((p) => p.id === defaultProgram) ? defaultProgram! : "");
  const attached = programs.find((p) => p.id === program);
  const [isPrivate, setIsPrivate] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [earned, setEarned] = useState<EarnedAchievement[]>([]);
  const [posted, setPosted] = useState(false);

  // Release preview URLs when photos are removed or the composer unmounts.
  const previews = useRef(new Set<string>());
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS_PER_POST - photos.length;
    const picked = [...files].slice(0, room).map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { key: preview, file, preview, alt: "" };
    });
    setPhotos((p) => [...p, ...picked]);
    if (files.length > room) setError(`Mỗi bài tối đa ${MAX_PHOTOS_PER_POST} ảnh.`);
  }

  function removePhoto(key: string) {
    URL.revokeObjectURL(key);
    previews.current.delete(key);
    setPhotos((p) => p.filter((x) => x.key !== key));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEarned([]);
    setPosted(false);
    if (!text.trim() && photos.length === 0 && !gpx && !program) {
      setError("Viết vài dòng, thêm ảnh, file GPX hoặc gắn giáo án.");
      return;
    }
    try {
      const uploaded: { url: string; alt: string }[] = [];
      for (const [i, p] of photos.entries()) {
        setProgress(`Đang tải ảnh ${i + 1}/${photos.length}…`);
        uploaded.push({ url: await uploadFile("photo", await preparePhoto(p.file)), alt: p.alt });
      }
      let gpxUrl: string | undefined;
      if (gpx) {
        setProgress("Đang tải file GPX…");
        gpxUrl = await uploadFile("gpx", gpx);
      }
      setProgress(gpx ? "Đang tính quãng đường và độ cao…" : "Đang đăng…");
      const res = await callApi<{ achievements?: EarnedAchievement[] }>("/api/posts", {
        body: { text, photos: uploaded, gpxUrl, tour: tour || undefined, program: program || undefined, visibility: isPrivate ? "private" : "public" },
      });
      photos.forEach((p) => removePhoto(p.key));
      setText("");
      setProgram("");
      setGpx(null);
      if (gpxInput.current) gpxInput.current.value = "";
      setEarned(res.achievements ?? []);
      setPosted(true);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
    setProgress(null);
  }

  const busy = progress !== null;

  return (
    <form onSubmit={submit} className="card p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="bg-grad-brand grid h-8 w-8 place-items-center rounded-lg text-green-ink">
          <PenLine className="h-4 w-4" aria-hidden="true" />
        </span>
        <label htmlFor={`${ids}-text`} className="font-bold">
          Chia sẻ chuyến đi của bạn
        </label>
      </div>
      <textarea
        id={`${ids}-text`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_POST_TEXT}
        rows={3}
        placeholder={attached ? "Giới thiệu giáo án: dành cho ai, tập xong làm được gì?" : "Chuyến đi thế nào? Đường, thời tiết, điều nên mang theo…"}
        className="field resize-y bg-surface"
      />

      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {photos.map((p, i) => (
            <li key={p.key}>
              <div className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={p.preview} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(p.key)}
                  aria-label={`Bỏ ảnh ${i + 1}`}
                  className="absolute top-1 right-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <input
                value={p.alt}
                onChange={(e) => setPhotos((all) => all.map((x) => (x.key === p.key ? { ...x, alt: e.target.value } : x)))}
                maxLength={200}
                placeholder="Mô tả ảnh"
                aria-label={`Mô tả ảnh ${i + 1} (không bắt buộc)`}
                className="mt-1 w-full rounded-lg border border-line px-2 py-1 text-xs"
              />
            </li>
          ))}
        </ul>
      )}

      {attached && (
        <p className={`mt-3 flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm ${THEME_BG[attached.theme]}`}>
          <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">
            <span className="opacity-75">Giáo án: </span>
            <b>{attached.title}</b>
          </span>
          <button type="button" onClick={() => setProgram("")} aria-label="Bỏ giáo án đã gắn" className="ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-md hover:bg-white/20">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}

      {gpx && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm">
          <Route className="h-4 w-4 shrink-0 text-orange" aria-hidden="true" />
          <span className="min-w-0 truncate">{gpx.name}</span>
          <button
            type="button"
            onClick={() => {
              setGpx(null);
              if (gpxInput.current) gpxInput.current.value = "";
            }}
            className="ml-auto text-muted hover:text-ink"
            aria-label="Bỏ file GPX"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id={`${ids}-photos`}
          onChange={(e) => {
            addPhotos(e.target.files);
            e.target.value = "";
          }}
        />
        <label
          htmlFor={`${ids}-photos`}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-orange-soft has-[:focus-visible]:outline-3 ${
            photos.length >= MAX_PHOTOS_PER_POST ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <ImagePlus className="h-4 w-4 text-orange" aria-hidden="true" />
          Ảnh
        </label>
        <input
          ref={gpxInput}
          type="file"
          accept=".gpx,application/gpx+xml"
          className="sr-only"
          id={`${ids}-gpx`}
          onChange={(e) => setGpx(e.target.files?.[0] ?? null)}
        />
        <label
          htmlFor={`${ids}-gpx`}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-orange-soft has-[:focus-visible]:outline-3"
        >
          <Route className="h-4 w-4 text-orange" aria-hidden="true" />
          File GPX
        </label>

        {programs.length > 0 && (
          <label className="relative inline-flex items-center">
            <span className="sr-only">Gắn giáo án của bạn</span>
            <ClipboardList className="pointer-events-none absolute left-3 h-4 w-4 text-orange" aria-hidden="true" />
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="max-w-[15rem] appearance-none truncate rounded-xl bg-surface py-2 pr-3.5 pl-9 text-sm font-semibold hover:bg-orange-soft"
            >
              <option value="">Gắn giáo án</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="sr-only" htmlFor={`${ids}-tour`}>
          Tour đã đi
        </label>
        <select
          id={`${ids}-tour`}
          value={tour}
          onChange={(e) => setTour(e.target.value)}
          className="max-w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm font-semibold"
        >
          <option value="">Không gắn tour</option>
          {tours.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.title}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="h-4 w-4 accent-[var(--teal)]" />
          Chỉ mình tôi xem
        </label>

        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary ml-auto py-2"
        >
          {busy ? "Đang đăng…" : "Đăng"}
        </button>
      </div>

      <div aria-live="polite">
        {progress && <p className="mt-3 text-sm text-muted">{progress}</p>}
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
            {error}
          </p>
        )}
        {posted && !error && (
          <p className="mt-3 rounded-xl bg-green-soft px-4 py-3 text-sm text-green-ink">
            Đã đăng.
            {earned.length > 0 && (
              <>
                {" "}
                Bạn vừa đạt {earned.length === 1 ? "thành tựu" : `${earned.length} thành tựu`}: <b>{earned.map((a) => a.name).join(", ")}</b>.{" "}
                <Link href="/ho-so" className="font-semibold underline">
                  Xem hồ sơ
                </Link>
              </>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
