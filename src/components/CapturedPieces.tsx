const WHITE_GLYPHS: Record<string, string> = { p: "♙", n: "♘", b: "♗", r: "♖", q: "♕" };
const BLACK_GLYPHS: Record<string, string> = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛" };

interface CapturedPiecesProps {
  /** Piece-type chars (p/n/b/r/q) of the captured pieces, most valuable first. */
  pieces: string[];
  /** The color the captured pieces themselves were — i.e. whose pieces were lost. */
  color: "white" | "black";
  /** Pass a positive number to show a "+N" material-lead badge on this row. */
  advantage?: number;
}

export function CapturedPieces({ pieces, color, advantage }: CapturedPiecesProps) {
  const glyphs = color === "white" ? WHITE_GLYPHS : BLACK_GLYPHS;
  return (
    <div className="flex items-center gap-0.5 min-h-[1.75rem] px-1 text-2xl leading-none text-neutral-700 dark:text-neutral-300">
      {pieces.map((p, i) => (
        <span key={i}>{glyphs[p]}</span>
      ))}
      {advantage ? (
        <span className="ml-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">+{advantage}</span>
      ) : null}
    </div>
  );
}
