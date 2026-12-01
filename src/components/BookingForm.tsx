"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { callApi } from "@/lib/client";
import { formatDate, vnd } from "@/lib/format";
import { DEPOSIT_PERCENT, depositFor, MAX_SEATS_PER_BOOKING } from "@/lib/pricing";

type Departure = { id: string; date: Date; price: number; left: number };

type Props = {
  departures: Departure[];
  defaultContact: { contactName: string; contactPhone: string } | null;
};

export function BookingForm({ departures, defaultContact }: Props) {
  const router = useRouter();
  const ids = useId();
  const firstOpen = departures.find((d) => d.left > 0);
  const [departureId, setDepartureId] = useState(firstOpen?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState(defaultContact?.contactName ?? "");
  const [phone, setPhone] = useState(defaultContact?.contactPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!firstOpen) {
    return <p className="mt-6 text-sm text-muted">Các ngày khởi hành đều đã hết chỗ. Quay lại sau hoặc xem tour khác.</p>;
  }

  const selected = departures.find((d) => d.id === departureId) ?? firstOpen;
  const maxSeats = Math.min(selected.left, MAX_SEATS_PER_BOOKING);
  const seats = Math.min(quantity, maxSeats);
  const total = selected.price * seats;
  const deposit = depositFor(total);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { booking } = await callApi<{ booking: { code: string } }>("/api/bookings", {
        body: { inventoryId: selected.id, quantity: seats, contactName: name, contactPhone: phone },
      });
      router.push(`/chuyen-cua-toi?moi=${encodeURIComponent(booking.code)}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      router.refresh(); // seat counts may have changed under us
    }
  }

  const input = "mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-ink placeholder:text-muted/70 focus:border-green-deep";

  return (
    <form onSubmit={submit} className="mt-6">
      <fieldset>
        <legend className="mb-3 font-bold">Chọn ngày khởi hành</legend>
        <div className="space-y-2">
          {departures.map((d) => {
            const soldOut = d.left === 0;
            const active = d.id === selected.id;
            return (
              <label
                key={d.id}
                className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-3 ${
                  soldOut ? "cursor-not-allowed bg-surface" : active ? "cursor-pointer bg-green text-green-ink" : "cursor-pointer bg-surface hover:bg-green-soft"
                } has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-green-deep`}
              >
                <input
                  type="radio"
                  name={`${ids}-departure`}
                  value={d.id}
                  checked={active}
                  disabled={soldOut}
                  onChange={() => setDepartureId(d.id)}
                  className="sr-only"
                />
                <span className={soldOut ? "text-muted line-through" : "font-medium"}>{formatDate(d.date)}</span>
                <span
                  className={`text-xs font-semibold ${
                    soldOut ? "text-muted" : active ? "text-green-ink" : d.left <= 4 ? "text-orange-deep" : "text-green-deep"
                  }`}
                >
                  {soldOut ? "Hết chỗ" : `Còn ${d.left} chỗ`}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 flex items-center justify-between gap-3">
        <span id={`${ids}-qty`} className="font-bold">
          Số người
        </span>
        <div className="flex items-center gap-1" role="group" aria-labelledby={`${ids}-qty`}>
          <button
            type="button"
            onClick={() => setQuantity(Math.max(1, seats - 1))}
            disabled={seats <= 1}
            aria-label="Bớt một người"
            className="grid h-10 w-10 place-items-center rounded-full border border-line disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <output className="w-10 text-center text-lg font-semibold" aria-live="polite">
            {seats}
          </output>
          <button
            type="button"
            onClick={() => setQuantity(Math.min(maxSeats, seats + 1))}
            disabled={seats >= maxSeats}
            aria-label="Thêm một người"
            className="grid h-10 w-10 place-items-center rounded-full border border-line disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <label className="block text-sm font-medium">
          Họ tên người liên hệ
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            className={input}
          />
        </label>
        <label className="block text-sm font-medium">
          Số điện thoại
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0912 345 678"
            className={input}
          />
        </label>
      </div>

      <dl className="mt-6 space-y-1.5 border-t border-line pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">
            {seats} × {vnd(selected.price)}
          </dt>
          <dd className="font-semibold">{vnd(total)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Cọc giữ chỗ ({DEPOSIT_PERCENT}%)</dt>
          <dd className="font-semibold">{vnd(deposit)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Trả đơn vị tổ chức khi đi</dt>
          <dd>{vnd(total - deposit)}</dd>
        </div>
      </dl>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-full bg-green px-6 py-3.5 font-semibold text-green-ink hover:brightness-95 disabled:opacity-60"
      >
        {busy ? "Đang giữ chỗ…" : `Giữ chỗ, cọc ${vnd(deposit)}`}
      </button>
      <p className="mt-3 text-xs text-muted">Chưa phải trả tiền ngay. Lối Mòn sẽ gọi để hướng dẫn chuyển cọc.</p>
    </form>
  );
}
