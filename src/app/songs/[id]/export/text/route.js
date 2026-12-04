import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/session';
import { getSong } from '@/lib/songs';
import { resolveSongStructure } from '@/lib/sheet/blocks';
import { transposeName } from '@/lib/chords/parse';
import { tokenizeSheet } from '@/lib/sheet/tokenize';
import { transposeSheet } from '@/lib/sheet/transpose';

function safeFilename(title = 'cancion') {
  return (
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'Cancion'
  );
}

export async function GET(_request, { params }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { id } = await params;
  const song = getSong(userId, id);
  if (!song) return NextResponse.json({ error: 'Canción no encontrada' }, { status: 404 });

  const key = song.songKey ? (song.transpose ? transposeName(song.songKey, song.transpose) : song.songKey) : '';
  const lines = [song.title];
  const metaParts = [];
  if (song.artist && song.artist !== 'Desconocido') metaParts.push(song.artist);
  if (key) metaParts.push(`Tonalidad: ${key}`);
  if (song.bpm) metaParts.push(`${song.bpm} BPM`);
  if (song.capo) metaParts.push(`Capo ${song.capo}`);
  if (metaParts.length > 0) lines.push(metaParts.join(' · '));
  lines.push('');

  const { sections, arrangement } = resolveSongStructure(song);
  const byId = new Map(sections.map((s) => [s.id, s]));

  for (const sectionId of arrangement) {
    const section = byId.get(sectionId);
    if (!section) continue;
    lines.push(`[${section.label}]`);
    const content = song.transpose
      ? transposeSheet(tokenizeSheet(section.content), song.transpose)
          .map((line) => line.text)
          .join('\n')
      : section.content;
    lines.push(content);
    lines.push('');
  }

  const text = lines.join('\n').trimEnd() + '\n';
  const suffix = key ? `_${key.replace('#', 's')}` : '';
  const filename = `${safeFilename(song.title)}${suffix}.txt`;

  return new NextResponse(text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
