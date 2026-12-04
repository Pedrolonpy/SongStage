import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/session';
import { getSong } from '@/lib/songs';
import { resolveSongStructure, textToChordPro } from '@/lib/sheet/blocks';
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
      .replace(/\s+/g, '-')
      .toLowerCase() || 'cancion'
  );
}

export async function GET(_request, { params }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { id } = await params;
  const song = getSong(userId, id);
  if (!song) return NextResponse.json({ error: 'Canción no encontrada' }, { status: 404 });

  const lines = [];
  lines.push(`{title: ${song.title}}`);
  if (song.artist && song.artist !== 'Desconocido') lines.push(`{artist: ${song.artist}}`);
  if (song.songKey) {
    const key = song.transpose ? transposeName(song.songKey, song.transpose) : song.songKey;
    lines.push(`{key: ${key}}`);
  }
  if (song.bpm) lines.push(`{tempo: ${song.bpm}}`);
  if (song.capo) lines.push(`{capo: ${song.capo}}`);
  lines.push('');

  const { sections, arrangement } = resolveSongStructure(song);
  const byId = new Map(sections.map((s) => [s.id, s]));

  for (const sectionId of arrangement) {
    const section = byId.get(sectionId);
    if (!section) continue;
    lines.push(`{comment: ${section.label}}`);
    let content = section.content;
    if (song.transpose) {
      content = transposeSheet(tokenizeSheet(content), song.transpose)
        .map((line) => line.text)
        .join('\n');
    }
    lines.push(textToChordPro(content));
    lines.push('');
  }

  const text = lines.join('\n').trimEnd() + '\n';
  const filename = `${safeFilename(song.title)}.chordpro`;

  return new NextResponse(text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
