import { api } from "./api";
import type { Contact, Conversation, CreateConversationPayload, Message } from "./types";

export function fetchContacts(): Promise<Contact[]> {
  return api.get<Contact[]>("/api/messages/contacts/");
}

export function fetchConversations(): Promise<Conversation[]> {
  return api.get<Conversation[]>("/api/messages/conversations/");
}

export function createConversation(data: CreateConversationPayload): Promise<Conversation> {
  return api.post<Conversation>("/api/messages/conversations/", data);
}

export function fetchMessages(conversationId: number): Promise<Message[]> {
  return api.get<Message[]>(`/api/messages/conversations/${conversationId}/messages/`);
}

export function sendMessage(conversationId: number, content: string): Promise<Message> {
  return api.post<Message>(`/api/messages/conversations/${conversationId}/messages/`, { content });
}

export function markAsRead(conversationId: number): Promise<void> {
  return api.post<void>(`/api/messages/conversations/${conversationId}/read/`, {});
}

export function addMembers(conversationId: number, userIds: number[]): Promise<void> {
  return api.post<void>(`/api/messages/conversations/${conversationId}/members/`, { user_ids: userIds });
}

export function removeMember(conversationId: number, userId: number): Promise<void> {
  return api.delete<void>(`/api/messages/conversations/${conversationId}/members/${userId}/`);
}
