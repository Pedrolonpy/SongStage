'use client';

import { useState } from 'react';
import { CalendarDays, MessageSquare, PanelLeft, Search, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ChatsShell({ teamName, events = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [activeChannel, setActiveChannel] = useState('team');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);

  const activeTitle =
    activeChannel === 'team'
      ? teamName
      : events.find((e) => String(e.id) === activeChannel)?.title ?? teamName;

  const filteredEvents = events.filter((e) =>
    e.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const sendMessage = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        channel: activeChannel,
        text,
        time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setDraft('');
  };

  const channelMessages = messages.filter((m) => m.channel === activeChannel);

  return (
    <div className="flex min-h-full flex-1">
      {/* Collapsible Secondary Panel (~240px) */}
      {sidebarOpen ? (
        <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card p-3 dark:bg-[#191b1c] lg:flex">
          <label className="mb-4 flex h-9 items-center gap-2 rounded-xl border border-input bg-card px-2.5 focus-within:ring-2 focus-within:ring-ring">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar chats"
              aria-label="Buscar chats"
              className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
          </label>

          <div className="space-y-5">
            <div className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Equipo
              </p>
              <button
                type="button"
                onClick={() => setActiveChannel('team')}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  activeChannel === 'team'
                    ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Users className="size-4 shrink-0" />
                <span className="truncate">{teamName}</span>
              </button>
            </div>

            <div className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Eventos
              </p>
              {filteredEvents.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-muted-foreground">Sin chats de eventos aún.</p>
              ) : (
                filteredEvents.map((ev) => {
                  const id = String(ev.id);
                  const active = activeChannel === id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setActiveChannel(id)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <CalendarDays className="size-4 shrink-0" />
                      <span className="truncate">{ev.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      ) : null}

      {/* Main Chat Thread */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            aria-label={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            className="hidden size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:grid"
          >
            <PanelLeft className="size-4" />
          </button>
          <span className="text-xs font-medium text-foreground">{activeTitle}</span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          {channelMessages.length === 0 ? (
            <div className="my-auto flex flex-col items-center gap-3 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
                <MessageSquare className="size-6" />
              </span>
              <div className="space-y-1">
                <p className="text-base font-semibold">Chat de {activeTitle}</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Coordina ensayos, tonalidades y avisos rápidos con tu equipo.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto pb-4">
              {channelMessages.map((msg) => (
                <div key={msg.id} className="ml-auto max-w-md rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                  <p>{msg.text}</p>
                  <p className="mt-1 text-right text-[10px] opacity-75">{msg.time}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={sendMessage} className="mt-4 flex items-center gap-2 rounded-2xl border border-border bg-card p-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Escribe un mensaje para ${activeTitle}…`}
              className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="icon" className="size-9 shrink-0 rounded-xl" disabled={!draft.trim()}>
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
