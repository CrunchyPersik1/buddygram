export type Profile = {
  id: string;
  username: string;
  display_name: string;
  avatar_color: string;
  avatar_url: string | null;
  banner_id: string;
  banner_url: string | null;
  frame_id: string;
  banner_frame: string;
  extra_usernames: string[];
  bio: string;
  theme: string;
  buddy_balance: number;
  bonus_claimed_at: string | null;
  created_at: string;
};

export type MessageKind = 'text' | 'voice' | 'circle' | 'gift';

export type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  kind: MessageKind;
  body: string | null;
  audio_path: string | null;
  video_path: string | null;
  gift_id: string | null;
  gift_sold_at: string | null;
  duration_ms: number | null;
  created_at: string;
  read_at: string | null;
};

export type ProfilePatch = Partial<
  Pick<
    Profile,
    | 'display_name'
    | 'bio'
    | 'avatar_url'
    | 'banner_id'
    | 'banner_url'
    | 'frame_id'
    | 'banner_frame'
    | 'theme'
    | 'extra_usernames'
  >
>;

export type AdminStats = {
  users: number;
  users_week: number;
  messages: number;
  messages_day: number;
  gifts: number;
  gifts_sold: number;
  balance: number;
};

export type AdminUser = {
  id: string;
  username: string;
  display_name: string;
  buddy_balance: number;
  created_at: string;
  messages: number;
  gifts: number;
  last_active: string | null;
};

export type AdminMessage = {
  id: string;
  kind: MessageKind;
  body: string | null;
  gift_id: string | null;
  created_at: string;
  sender: string | null;
  recipient: string | null;
};
