export type Source = {
  id: number;
  filename: string;
  page?: number;
  excerpt: string;
  score: number;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

export type Stats = {
  documents: number;
  chunks: number;
  collection: string;
};

