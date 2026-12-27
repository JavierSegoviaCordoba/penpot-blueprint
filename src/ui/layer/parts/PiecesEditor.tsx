import { useState } from 'react';
import type { Piece } from '../../../format';
import { segmentsOf } from '../../../model/pieces';
import { insertPiece, type Range, rangeOver, wordsOf } from '../../../model/select';
import { readableTheme } from '../../contrast';
import { useOpened } from '../../context';
import { PiecePanel } from './PiecePanel';

/**
 * The words of a text. A click on one, or on several with Shift, says that they come from the app or
 * that they have their own look.
 */
export function PiecesEditor({
  words,
  pieces,
  onChange,
}: {
  words: string;
  pieces: Piece[];
  onChange: (pieces: Piece[]) => void;
}) {
  const { file, theme } = useOpened();
  const { tokens } = file;
  const [range, setRange] = useState<Range>();
  const segments = segmentsOf(words, pieces);
  const chosen = segments.find((segment) => segment.piece && segment.start === range?.start)?.piece;

  const choose = (next: Range, extend: boolean) => {
    if (extend && range && !chosen) return setRange(rangeOver(range, next, segments));
    const same = range?.start === next.start && range.end === next.end;
    setRange(same ? undefined : next);
  };
  const colorOf = (piece: Piece) => tokens.find((token) => token.name === piece.color)?.value;
  const colors = pieces.flatMap((piece) => colorOf(piece) ?? []);
  const change = (piece: Piece | undefined) => {
    const others = pieces.filter((other) => other !== chosen);
    if (!piece) {
      setRange(undefined);
      return onChange(others);
    }
    if (chosen) return onChange(pieces.map((other) => (other === chosen ? piece : other)));
    onChange(insertPiece(words, others, piece, range!));
  };

  return (
    <>
      <p className="words" data-theme={readableTheme(colors, theme)}>
        {segments.map((segment) =>
          segment.piece ? (
            <button
              key={segment.start}
              className={segment.piece.data ? 'data' : 'styled'}
              style={{ color: colorOf(segment.piece) }}
              aria-pressed={range?.start === segment.start}
              onClick={() => choose(segment, false)}
            >
              {segment.piece.data ? `{${segment.piece.name}}` : segment.text}
            </button>
          ) : (
            wordsOf(segment).map((word) =>
              word.blank ? (
                word.text
              ) : (
                <button
                  key={word.start}
                  aria-pressed={!!range && word.start >= range.start && word.end <= range.end}
                  onClick={(event) => choose(word, event.shiftKey)}
                >
                  {word.text}
                </button>
              ),
            )
          ),
        )}
      </p>
      {range ? (
        <PiecePanel
          key={range.start}
          words={words.slice(range.start, range.end)}
          piece={chosen}
          taken={pieces.filter((piece) => piece !== chosen).map((piece) => piece.name)}
          onChange={change}
        />
      ) : (
        <p className="help">
          Click a word if the app puts it, or if it has its own color. Shift and click for several.
        </p>
      )}
    </>
  );
}
