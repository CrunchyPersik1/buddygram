export type Profile = {
  id: string;
  username: string;
  display_name: string;
  avatar_color: string;
  created_at: string;
};

export type MessageKind = 'text' | 'voice';

export type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  kind: MessageKind;
  body: string | null;
  audio_path: string | null;
  duration_ms: number | null;
  created_at: string;
  read_at: string | null;
};
