// Ready WhatsApp messages for a student request. He can still change the text in WhatsApp before sending.
// The "accepted" one is his own text from the settings.
import { inr } from "./store";

export type MessageId = "details" | "accepted" | "ready" | "decline";

export const MESSAGES: { id: MessageId; label: string; text?: string }[] = [
  { id: "accepted", label: "We can take it" },
  { id: "details", label: "Need more details", text: "Hi {name}, this is SRC e-solutions about your project request {ref} ({title}). We need a few more details from you. Please tell us: " },
  { id: "ready", label: "It's ready", text: "Hi {name}, good news! Your project {ref} ({title}) is ready.{balance} When is a good time to hand it over?" },
  { id: "decline", label: "Can't take it", text: "Hi {name}, thank you for sending us your project request {ref} ({title}). Sorry, we can't take it up this time. All the best for your project!" },
];

/** The message that fits a request right now, for the main WhatsApp buttons */
export const messageFor = (status: string): MessageId =>
  status === "completed" ? "ready" : status === "rejected" ? "decline" : status === "accepted" || status === "in_progress" ? "accepted" : "details";

export const fillMessage = (text: string, r: { studentName: string; refCode: string; title: string; balance: number }) => {
  const words: Record<string, string> = { name: r.studentName.trim().split(/\s+/)[0], ref: r.refCode, title: r.title, balance: r.balance > 0 ? ` The balance to pay is ${inr(r.balance)}.` : "" };
  return text.replace(/{(name|ref|title|balance)}/g, (_, k) => words[k]);
};
