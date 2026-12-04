'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, QrCode, Smartphone, Wifi, X } from 'lucide-react';

export function QrAccessModal({ open, pathname = '/', onClose }) {
  const [networkUrl, setNetworkUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoading(true);

    async function loadQr() {
      try {
        const res = await fetch('/api/network-info', { cache: 'no-store' });
        const data = await res.json();
        const base = data?.baseUrl || window.location.origin;
        const fullUrl = `${base}/?launch=qr`;
        if (cancelled) return;
        setNetworkUrl(fullUrl);

        const pngUrl = await QRCode.toDataURL(fullUrl, {
          width: 260,
          margin: 2,
          color: {
            dark: '#12222A',
            light: '#FFFFFF',
          },
        });
        if (!cancelled) setQrDataUrl(pngUrl);
      } catch {
        if (!cancelled) {
          const fallback = `${window.location.origin}/?launch=qr`;
          setNetworkUrl(fallback);
          QRCode.toDataURL(fallback, { width: 260, margin: 2 })
            .then((url) => !cancelled && setQrDataUrl(url))
            .catch(() => {});
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadQr();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!networkUrl) return;
    try {
      await navigator.clipboard.writeText(networkUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E8EC] px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-xl bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
              <QrCode className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Abrir en el teléfono</h3>
              <p className="text-[11px] text-muted-foreground">Misma red Wi-Fi local</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center space-y-4 p-5 text-center">
          <div className="flex size-[232px] items-center justify-center rounded-2xl border border-[#E6E8EC] bg-white p-3 shadow-2xs dark:border-zinc-700">
            {loading || !qrDataUrl ? (
              <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                <Smartphone className="size-6 animate-pulse text-[#0066FF]" />
                <span>Generando QR…</span>
              </div>
            ) : (
              <img
                src={qrDataUrl}
                alt="Código QR para abrir SongStage en el teléfono"
                className="h-full w-full rounded-lg object-contain"
              />
            )}
          </div>

          <div className="w-full space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Wifi className="size-3.5" />
              <span>Escanea con la cámara de tu celular</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-[#E6E8EC] bg-[#F5F6F8] px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground">
                {networkUrl || 'Detectando IP local…'}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                title="Copiar dirección"
                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-white px-2 text-[11px] font-medium text-foreground ring-1 ring-[#E6E8EC] hover:bg-zinc-50 dark:bg-zinc-900 dark:ring-zinc-700"
              >
                {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
