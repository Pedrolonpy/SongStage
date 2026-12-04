'use client';

import { useMemo, useState } from 'react';
import { tokenizeSheet } from '@/lib/sheet/tokenize';
import { transposeSheet } from '@/lib/sheet/transpose';
import { pairLine, wordsOf } from '@/lib/sheet/pair';
import { formatChordNotation } from '@/lib/chords/notation';
import { fontCssFor } from '@/lib/appearance';
import { ChordDialog } from '@/components/chord-dialog';
import { cn } from '@/lib/utils';

function ChordButton({ text, label, onSelect, style, className }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(text)}
      style={style}
      className={cn(
        'relative rounded-sm font-bold leading-tight text-chord',
        'after:absolute after:-inset-x-1 after:-inset-y-0.5 hover:opacity-85',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
    >
      {label ?? text}
    </button>
  );
}

const KEEP_SPACING = 'whitespace-pre-wrap [overflow-wrap:anywhere]';

function ExactLine({ line, onSelect, chordMode, currentKey, chordStyle }) {
  const parts = [];
  let cursor = 0;

  for (const token of line.tokens) {
    if (token.column > cursor) parts.push(line.text.slice(cursor, token.column));

    parts.push(
      token.chord ? (
        <ChordButton
          key={`${token.column}-${token.text}`}
          text={token.text}
          label={formatChordNotation(token.text, currentKey, chordMode)}
          onSelect={onSelect}
          style={chordStyle}
        />
      ) : (
        <span key={`${token.column}-mark`} style={chordStyle} className="font-bold">
          {token.text}
        </span>
      ),
    );
    cursor = token.column + token.text.length;
  }

  if (cursor < line.text.length) parts.push(line.text.slice(cursor));

  return <div className={cn('font-bold leading-snug', KEEP_SPACING)}>{parts}</div>;
}

/**
 * Renders paired chord + syllable fragments using `inline-flex flex-col` so chords stay
 * crisply aligned directly above each syllable with proportional sans-serif/serif fonts,
 * without relying on monospace space padding.
 */
function WrappedPair({ chordLine, lyricLine, onSelect, chordMode, currentKey, chordStyle, lyricStyle }) {
  const words = wordsOf(pairLine(chordLine, lyricLine));

  return (
    <div className="mb-1 flex flex-wrap items-end leading-tight">
      {words.map((word, wordIndex) => {
        const nextWord = words[wordIndex + 1];
        const nextWordStartsWithChord = Boolean(nextWord?.[0]?.chord);

        return (
          <span key={wordIndex} className="inline-flex min-w-0 items-end">
            {word.map((segment, segmentIndex) => {
              const nextSegment = word[segmentIndex + 1];
              const isMidWordSplit =
                Boolean(nextSegment) &&
                Boolean(segment.text) &&
                Boolean(nextSegment.text) &&
                !/\s$/.test(segment.text) &&
                !/^\s/.test(nextSegment.text);

              // Only reserve chord width when ANOTHER chord immediately follows (real collision risk).
              // Otherwise float the chord cleanly above the syllable so words stay 100% intact.
              const hasImmediateNextChord = Boolean(nextSegment?.chord) || (!nextSegment && nextWordStartsWithChord);
              const needsCollisionReserve = Boolean(segment.chord) && hasImmediateNextChord;
              const showMidWordHyphens = needsCollisionReserve && isMidWordSplit;

              if (!needsCollisionReserve) {
                return (
                  <span key={segmentIndex} className="relative inline-block pt-[1.3em] align-bottom">
                    {segment.chord?.chord ? (
                      <ChordButton
                        text={segment.chord.text}
                        label={formatChordNotation(segment.chord.text, currentKey, chordMode)}
                        onSelect={onSelect}
                        style={chordStyle}
                        className="absolute top-0 left-0 whitespace-nowrap text-left"
                      />
                    ) : segment.chord ? (
                      <span
                        style={chordStyle}
                        className="absolute top-0 left-0 leading-tight font-bold whitespace-nowrap"
                      >
                        {segment.chord.text}
                      </span>
                    ) : null}
                    <span style={lyricStyle} className={cn('font-normal leading-snug', KEEP_SPACING)}>
                      {segment.text || '\u00A0'}
                    </span>
                  </span>
                );
              }

              return (
                <span key={segmentIndex} className="inline-flex flex-col items-start justify-end align-bottom">
                  {segment.chord?.chord ? (
                    <ChordButton
                      text={segment.chord.text}
                      label={formatChordNotation(segment.chord.text, currentKey, chordMode)}
                      onSelect={onSelect}
                      style={chordStyle}
                      className="pr-1.5 pb-0.5 text-left whitespace-nowrap"
                    />
                  ) : (
                    <span style={chordStyle} className="pr-1.5 pb-0.5 leading-tight font-bold whitespace-nowrap">
                      {segment.chord.text}
                    </span>
                  )}
                  <span style={lyricStyle} className="flex w-full items-baseline font-normal leading-snug">
                    <span className={cn('shrink-0', KEEP_SPACING)}>{segment.text || '\u00A0'}</span>
                    {showMidWordHyphens ? (
                      <span
                        aria-hidden
                        className="w-0 min-w-0 flex-1 overflow-hidden text-center tracking-tighter whitespace-nowrap opacity-60 select-none"
                      >
                        ----------
                      </span>
                    ) : null}
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
}

export function SheetView({
  body,
  transpose = 0,
  showChords = true,
  showLyrics = true,
  chordMode = 'american',
  currentKey = '',
  wrap = true,
  fontSize = null,
  chordFontSize = null,
  lyricFontSize = null,
  fontFamily = null,
  chordColor = null,
  lyricColor = null,
  shapes,
  songId = null,
  prefs,
  onChord = null,
}) {
  const [chord, setChord] = useState(null);
  const select = onChord ?? setChord;

  const chordStyle = useMemo(() => {
    const s = {};
    if (chordFontSize) s.fontSize = chordFontSize;
    if (chordColor) s.color = chordColor;
    return Object.keys(s).length > 0 ? s : undefined;
  }, [chordFontSize, chordColor]);

  const lyricStyle = useMemo(() => {
    const s = {};
    if (lyricFontSize) s.fontSize = lyricFontSize;
    if (lyricColor) s.color = lyricColor;
    return Object.keys(s).length > 0 ? s : undefined;
  }, [lyricFontSize, lyricColor]);

  const rootStyle = useMemo(() => {
    const s = { fontFamily: fontFamily || fontCssFor('inter') };
    if (fontSize) s['--sheet-size'] = `${fontSize}rem`;
    if (lyricColor) s.color = lyricColor;
    return s;
  }, [fontFamily, fontSize, lyricColor]);

  const lines = useMemo(
    () => transposeSheet(tokenizeSheet(body), transpose),
    [body, transpose],
  );

  const paired = wrap && showChords && showLyrics;

  const rendered = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (line.type === 'section') {
      rendered.push(
        <div
          key={index}
          className="mt-5 mb-1 font-sans text-xs font-semibold tracking-widest text-muted-foreground uppercase first:mt-0"
        >
          {line.label}
        </div>,
      );
      continue;
    }

    if (line.type === 'tab') {
      if (showChords) {
        rendered.push(
          <div key={index} className={cn('font-mono text-[0.9em] text-muted-foreground', KEEP_SPACING)}>
            {line.text}
          </div>,
        );
      }
      continue;
    }

    if (line.type === 'chords') {
      if (!showChords) continue;

      const lyricLine = paired && lines[index + 1]?.type === 'lyrics' ? lines[index + 1] : null;

      if (lyricLine) {
        rendered.push(
          <WrappedPair
            key={index}
            chordLine={line}
            lyricLine={lyricLine}
            onSelect={select}
            chordMode={chordMode}
            currentKey={currentKey}
            chordStyle={chordStyle}
            lyricStyle={lyricStyle}
          />,
        );
        index += 1;
      } else {
        rendered.push(
          <ExactLine
            key={index}
            line={line}
            onSelect={select}
            chordMode={chordMode}
            currentKey={currentKey}
            chordStyle={chordStyle}
          />,
        );
      }
      continue;
    }

    if (line.type === 'lyrics') {
      if (showLyrics) {
        rendered.push(
          <div key={index} style={lyricStyle} className={cn('font-normal leading-snug', paired ? undefined : KEEP_SPACING)}>
            {line.text}
          </div>,
        );
      }
      continue;
    }

    rendered.push(<div key={index} className={showChords && showLyrics ? 'h-2.5' : 'h-1.5'} />);
  }

  return (
    <>
      <div className="chord-sheet min-w-0 text-sheet-foreground" style={rootStyle}>
        {rendered}
      </div>

      {onChord ? null : (
        <ChordDialog chord={chord} shapes={shapes} songId={songId} prefs={prefs} onClose={() => setChord(null)} />
      )}
    </>
  );
}
