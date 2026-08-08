export interface GameRow {
  id: string;
  moves: string[];
  white_id: string | null;
  black_id: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}
