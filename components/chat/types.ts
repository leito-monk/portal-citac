export interface ChatUser {
  id: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
}

export interface ChatAttachment {
  url: string;
  name: string;
  size: number;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  userId: string;
  body: string;
  replyTo: string | null;
  attachments: ChatAttachment[] | null;
  reactions: Record<string, string[]> | null;
  editedAt: string | null;
  deleted: boolean;
  createdAt: string;
  user?: ChatUser;
}

export type ChannelType = 'general' | 'company' | 'sector' | 'dm';

export interface ChatChannel {
  id: string;
  name: string;
  nameZh: string | null;
  type: ChannelType;
  companyId: string | null;
}

export interface ChatMission {
  id: string;
  name: string;
  nameZh: string | null;
  channels: ChatChannel[];
}

export interface ChatAppUser {
  id: string;
  name: string | null;
  role: string;
}

export interface ChatCompany {
  id: string;
  name: string;
  nameZh: string | null;
}
